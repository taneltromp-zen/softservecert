// What a Stripe subscription event means for a SoftServeCert account.
// Kept apart from the webhook so it can be tested without Stripe or Supabase.

// past_due: the terms keep the plan running while Stripe retries a failed payment.
// Stripe ends the subscription (canceled or unpaid) when it gives up.
const PAID_STATUSES = ['active', 'trialing', 'past_due']

// The Stripe account also sells other products. Only checkouts from the
// SoftServeCert payment links carry this metadata.
const isOurs = (session) => session?.mode === 'subscription' && session.metadata?.app === 'softservecert'

const idOf = (value) => (typeof value === 'string' ? value : value?.id) || null

export async function findUser(admin, { userId, email }) {
  if (userId) {
    const { data, error } = await admin.getUserById(userId)
    if (data?.user) return data.user
    if (error && error.status !== 404) throw error
  }
  if (!email) return null
  const wanted = email.toLowerCase()
  const perPage = 1000
  for (let page = 1; ; page++) {
    const { data, error } = await admin.listUsers({ page, perPage })
    if (error) throw error
    const match = data.users.find((u) => u.email?.toLowerCase() === wanted)
    if (match) return match
    if (data.users.length < perPage) return null
  }
}

// Returns a short result for the log. Throws when Stripe or Supabase fails, so Stripe retries.
export async function handleBillingEvent(event, { stripe, admin }) {
  let session
  let subscriptionId
  if (event.type === 'checkout.session.completed') {
    session = event.data.object
    subscriptionId = idOf(session.subscription)
  } else if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
    // The subscription doesn't say which account it belongs to. The checkout that created it does.
    subscriptionId = event.data.object.id
    const { data } = await stripe.checkout.sessions.list({ subscription: subscriptionId, limit: 1 })
    session = data[0]
  } else {
    return 'ignored: event type'
  }
  if (!isOurs(session) || !subscriptionId) return 'ignored: not a SoftServeCert subscription'

  const user = await findUser(admin, {
    userId: session.client_reference_id,
    email: session.customer_details?.email || session.customer_email,
  })
  if (!user) return `no account found for ${subscriptionId}`

  // Events can arrive late or out of order, so use the status Stripe has now.
  const { status } = await stripe.subscriptions.retrieve(subscriptionId)
  const paid = PAID_STATUSES.includes(status)

  // Someone who cancelled and subscribed again keeps access when the old subscription ends.
  const current = user.app_metadata?.stripe_subscription_id
  if (!paid && current && current !== subscriptionId) return `ignored: ${subscriptionId} was replaced by ${current}`

  const { error } = await admin.updateUserById(user.id, {
    app_metadata: { paid, stripe_subscription_id: subscriptionId },
  })
  if (error) throw error
  return `paid=${paid} (${status}) for user ${user.id}`
}

// The signed-in technician's own subscription. app_metadata can only be written by our
// server, so the id is trusted. Returns null when there is nothing to manage.
export async function manageSubscription(user, action, { stripe }) {
  const id = user.app_metadata?.stripe_subscription_id
  if (!id) return null
  let sub = await stripe.subscriptions.retrieve(id)
  if (!PAID_STATUSES.includes(sub.status)) return null
  if (action === 'cancel' || action === 'resume') {
    // Access stays until the end of the month already paid for; the webhook locks the account then.
    sub = await stripe.subscriptions.update(id, { cancel_at_period_end: action === 'cancel' })
  }
  const end = sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end
  return {
    cancelled: Boolean(sub.cancel_at_period_end),
    until: end ? new Date(end * 1000).toISOString().slice(0, 10) : null,
  }
}
