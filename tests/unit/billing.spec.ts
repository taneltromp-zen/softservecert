import { test, expect } from '@playwright/test'
import Stripe from 'stripe'
import { handleBillingEvent, manageSubscription } from '../../api/_billing.js'
import subscription from '../../api/subscription.js'
import webhook from '../../api/stripe-webhook.js'

type User = { id: string; email: string; app_metadata: Record<string, unknown> }

const checkout = (over = {}) => ({
  mode: 'subscription', metadata: { app: 'softservecert', plan: 'founding' }, subscription: 'sub_1',
  client_reference_id: 'u1', customer_details: { email: 'mike@example.com' }, ...over,
})

function setup({ status = 'active', session = checkout() as object | null, meta = {}, users }: { status?: string; session?: object | null; meta?: object; users?: User[] } = {}) {
  const all: User[] = users || [{ id: 'u1', email: 'mike@example.com', app_metadata: { provider: 'email', ...meta } }]
  const state = { status }
  const stripe = {
    checkout: { sessions: { list: async () => ({ data: session ? [session] : [] }) } },
    subscriptions: { retrieve: async () => ({ status: state.status }) },
  }
  const admin = {
    getUserById: async (id: string) => {
      const user = all.find((u) => u.id === id)
      return user ? { data: { user }, error: null } : { data: { user: null }, error: { status: 404 } }
    },
    listUsers: async ({ page, perPage }: { page: number; perPage: number }) => ({ data: { users: all.slice((page - 1) * perPage, page * perPage) }, error: null }),
    updateUserById: async (id: string, { app_metadata }: { app_metadata: object }) => {
      Object.assign(all.find((u) => u.id === id)!.app_metadata, app_metadata)
      return { error: null }
    },
  }
  const send = (type: string, object: object) => handleBillingEvent({ type, data: { object } }, { stripe, admin })
  return { all, state, send }
}

test.describe('billing events', () => {
  test('paying unlocks the account, cancelling locks it again', async () => {
    const { all, state, send } = setup()
    await send('checkout.session.completed', checkout())
    expect(all[0].app_metadata).toEqual({ provider: 'email', paid: true, stripe_subscription_id: 'sub_1' })
    // Cancelled at period end: still active until the paid month is over.
    await send('customer.subscription.updated', { id: 'sub_1', cancel_at_period_end: true })
    expect(all[0].app_metadata.paid).toBe(true)
    state.status = 'canceled'
    await send('customer.subscription.deleted', { id: 'sub_1' })
    expect(all[0].app_metadata.paid).toBe(false)
  })

  test('a late "updated" event does not unlock a cancelled account', async () => {
    const { all, send } = setup({ status: 'canceled', meta: { paid: false, stripe_subscription_id: 'sub_1' } })
    await send('customer.subscription.updated', { id: 'sub_1', status: 'active' })
    expect(all[0].app_metadata.paid).toBe(false)
  })

  test('an old subscription ending does not lock someone who subscribed again', async () => {
    const { all, send } = setup({ status: 'canceled', meta: { paid: true, stripe_subscription_id: 'sub_2' } })
    await send('customer.subscription.deleted', { id: 'sub_1' })
    expect(all[0].app_metadata.paid).toBe(true)
  })

  test('other products in the same Stripe account are ignored', async () => {
    const { all, send } = setup({ session: checkout({ metadata: { app: 'other' } }) })
    await send('checkout.session.completed', checkout({ metadata: {} }))
    await send('customer.subscription.updated', { id: 'sub_9' })
    expect(all[0].app_metadata.paid).toBeUndefined()
  })

  test('without an account id, the email is matched past the first page of users', async () => {
    const users = Array.from({ length: 1500 }, (_, i) => ({ id: `u${i}`, email: `user${i}@example.com`, app_metadata: {} as Record<string, unknown> }))
    const { all, send } = setup({ users })
    await send('checkout.session.completed', checkout({ client_reference_id: null, customer_details: { email: 'User1400@example.com' } }))
    expect(all.filter((u) => u.app_metadata.paid).map((u) => u.id)).toEqual(['u1400'])
  })
})

test('a failed renewal keeps access while Stripe retries, then locks', async () => {
  const { all, state, send } = setup({ status: 'past_due', meta: { paid: true, stripe_subscription_id: 'sub_1' } })
  await send('customer.subscription.updated', { id: 'sub_1' })
  expect(all[0].app_metadata.paid).toBe(true)
  state.status = 'unpaid'
  await send('customer.subscription.updated', { id: 'sub_1' })
  expect(all[0].app_metadata.paid).toBe(false)
})

test.describe('managing a subscription', () => {
  const fake = (status = 'active') => {
    const sub = { status, cancel_at_period_end: false, current_period_end: Date.UTC(2027, 0, 25, 8) / 1000 }
    const updated: string[] = []
    const stripe = { subscriptions: {
      retrieve: async () => ({ ...sub }),
      update: async (id: string, change: object) => { updated.push(id); return { ...Object.assign(sub, change) } },
    } }
    return { stripe, updated }
  }
  const user = { id: 'u1', app_metadata: { paid: true, stripe_subscription_id: 'sub_1' } }

  test('cancel stops the renewal at the end of the paid month, resume undoes it', async () => {
    const { stripe, updated } = fake()
    expect(await manageSubscription(user, undefined, { stripe })).toEqual({ cancelled: false, until: '2027-01-25' })
    expect(updated).toEqual([])
    expect(await manageSubscription(user, 'cancel', { stripe })).toEqual({ cancelled: true, until: '2027-01-25' })
    expect(await manageSubscription(user, 'resume', { stripe })).toEqual({ cancelled: false, until: '2027-01-25' })
    expect(updated).toEqual(['sub_1', 'sub_1'])
  })

  test('nothing is changed without a running subscription', async () => {
    const { stripe, updated } = fake('canceled')
    expect(await manageSubscription(user, 'cancel', { stripe })).toBeNull()
    expect(await manageSubscription({ id: 'u2', app_metadata: {} }, 'cancel', { stripe })).toBeNull()
    expect(updated).toEqual([])
  })

  test('the endpoint refuses callers who are not signed in', async () => {
    const names = ['STRIPE_SECRET_KEY', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']
    const before = names.map((n) => process.env[n])
    Object.assign(process.env, { STRIPE_SECRET_KEY: 'unit', SUPABASE_URL: 'http://localhost:1', SUPABASE_SERVICE_ROLE_KEY: 'unit' })
    try {
      const res = { code: 0, status(c: number) { this.code = c; return this }, json() { return this }, setHeader() {} }
      await subscription({ method: 'POST', headers: {}, body: { action: 'cancel' } }, res)
      expect(res.code).toBe(401)
    } finally {
      names.forEach((n, i) => { if (before[i] === undefined) delete process.env[n]; else process.env[n] = before[i] })
    }
  })
})

test('the webhook accepts a signed message and refuses a bad signature', async () => {
  const names = ['STRIPE_WEBHOOK_SECRET', 'STRIPE_SECRET_KEY', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']
  const before = names.map((n) => process.env[n])
  Object.assign(process.env, { STRIPE_WEBHOOK_SECRET: 'whsec_unit', STRIPE_SECRET_KEY: 'unit', SUPABASE_URL: 'http://localhost:1', SUPABASE_SERVICE_ROLE_KEY: 'unit' })
  try {
    const payload = JSON.stringify({ id: 'evt_1', object: 'event', type: 'invoice.paid', data: { object: {} } })
    const post = async (signature: string) => {
      const res = { code: 0, status(c: number) { this.code = c; return this }, json() { return this }, send() { return this }, setHeader() {}, end() { return this } }
      await webhook({ method: 'POST', headers: { 'stripe-signature': signature }, async *[Symbol.asyncIterator]() { yield Buffer.from(payload) } }, res)
      return res.code
    }
    const signature = await new Stripe('unit').webhooks.generateTestHeaderStringAsync({ payload, secret: 'whsec_unit' })
    expect(await post(signature)).toBe(200)
    expect(await post('t=1,v1=bad')).toBe(400)
  } finally {
    names.forEach((n, i) => { if (before[i] === undefined) delete process.env[n]; else process.env[n] = before[i] })
  }
})
