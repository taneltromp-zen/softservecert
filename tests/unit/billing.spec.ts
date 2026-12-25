import { test, expect } from '@playwright/test'
import Stripe from 'stripe'
import { handleBillingEvent } from '../../api/_billing.js'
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
