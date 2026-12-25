// Lets a signed-in technician see, cancel or resume their own subscription.
// GET  -> { subscription: { cancelled, until } | null }
// POST { "action": "cancel" | "resume" } -> the same, after the change
// Uses the same Vercel environment variables as stripe-webhook.js.

import { createClient } from '@supabase/supabase-js'
import { manageSubscription } from './_billing.js'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { STRIPE_SECRET_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
  if (!STRIPE_SECRET_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('Missing required env vars for subscription management')
    return res.status(500).json({ error: 'Server configuration incomplete' })
  }

  const token = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1]
  if (!token) return res.status(401).json({ error: 'Sign in first' })

  let action
  if (req.method === 'POST') {
    // Vercel parses the body when it is read, and throws if it isn't valid JSON.
    try { action = req.body?.action } catch { /* refused below */ }
    if (action !== 'cancel' && action !== 'resume') return res.status(400).json({ error: 'Unknown action' })
  }

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
    const { data, error } = await supabase.auth.getUser(token)
    if (error || !data?.user) return res.status(401).json({ error: 'Sign in first' })

    const Stripe = (await import('stripe')).default
    const stripe = new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2024-12-18.acacia' })
    const subscription = await manageSubscription(data.user, action, { stripe })
    if (action) console.log(`subscription ${action} by user ${data.user.id}: ${JSON.stringify(subscription)}`)
    return res.status(200).json({ subscription })
  } catch (err) {
    console.error('Subscription request failed:', err)
    return res.status(502).json({ error: 'Could not reach the payment service' })
  }
}
