// Stripe subscription webhook for SoftServeCert.
// Marks users as paid / unpaid in Supabase auth.users.raw_app_meta_data.paid
// so the free-certificate-limit trigger can allow more than 5 certificates.
//
// Required environment variables (set in Vercel):
//   STRIPE_WEBHOOK_SECRET     – from Stripe Dashboard → Webhooks → signing secret
//   STRIPE_SECRET_KEY         – Stripe secret key (sk_live_... or sk_test_...)
//   SUPABASE_URL              – https://xxxx.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY – service_role key (never expose to frontend)

import { createClient } from '@supabase/supabase-js'

export const config = {
  api: {
    bodyParser: false, // we need the raw body for signature verification
  },
}

async function getRawBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  return Buffer.concat(chunks)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).end('Method Not Allowed')
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  const stripeKey = process.env.STRIPE_SECRET_KEY
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!webhookSecret || !stripeKey || !supabaseUrl || !serviceKey) {
    console.error('Missing required env vars for Stripe webhook')
    return res.status(500).json({ error: 'Server configuration incomplete' })
  }

  let event
  try {
    const rawBody = await getRawBody(req)
    const sig = req.headers['stripe-signature']
    // Dynamic import so the function stays small if Stripe is not always needed
    const Stripe = (await import('stripe')).default
    const stripe = new Stripe(stripeKey, { apiVersion: '2024-12-18.acacia' })
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret)
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message)
    return res.status(400).send(`Webhook Error: ${err.message}`)
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object
        const userId = session.client_reference_id
        const email = session.customer_details?.email || session.customer_email
        if (session.mode === 'subscription' && (userId || email)) {
          await markPaid(supabase, { userId, email }, true)
        }
        break
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = event.data.object
        const active = ['active', 'trialing'].includes(sub.status)
        const customerId = sub.customer
        // Look up the user by Stripe customer id stored earlier, or by email from the subscription
        // For simplicity we rely on client_reference_id from the original checkout;
        // if you later store stripe_customer_id in metadata you can look it up here.
        // Fallback: try to find user by email if available on the subscription.
        const email = sub.metadata?.email || null
        if (email || sub.metadata?.user_id) {
          await markPaid(supabase, { userId: sub.metadata?.user_id, email }, active)
        }
        break
      }
      default:
        // ignore other events
        break
    }
    return res.status(200).json({ received: true })
  } catch (err) {
    console.error('Webhook handler error:', err)
    return res.status(500).json({ error: 'Webhook processing failed' })
  }
}

async function markPaid(supabase, { userId, email }, paid) {
  let targetId = userId
  if (!targetId && email) {
    // Find user by email
    const { data: users, error } = await supabase.auth.admin.listUsers()
    if (error) throw error
    const match = users.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())
    if (match) targetId = match.id
  }
  if (!targetId) {
    console.warn('Could not identify user for paid status update', { userId, email })
    return
  }

  const { error } = await supabase.auth.admin.updateUserById(targetId, {
    app_metadata: { paid },
  })
  if (error) throw error
  console.log(`Set paid=${paid} for user ${targetId}`)
}
