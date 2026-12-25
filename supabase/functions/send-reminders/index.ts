// Daily job: email each client whose machine is due in 3 days, for clients
// the technician switched to "Email automatically". Sent through Resend.
// Called once a day by pg_cron (see migration 20261217113000_auto_reminders.sql).
//
// Secrets (Supabase → Edge Functions → Secrets):
//   RESEND_API_KEY  from resend.com, for a verified domain
//   REMINDER_FROM   e.g. "SoftServeCert <reminders@softservecert.com>"
// The cron job sends a random secret kept in Vault (reminders_cron_secret);
// reminders_cron_ok() checks it, so nobody else can trigger sends.
// ?dry=1 lists what would be sent without sending or logging anything.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { DAYS_AHEAD, addDays, clientKey, machineKey, latestByMachine, message, dailyLimit } from './logic.ts'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: ok } = await sb.rpc('reminders_cron_ok', { p_secret: req.headers.get('x-cron-secret') || '' })
  if (ok !== true) return json({ error: 'forbidden' }, 403)
  const dry = new URL(req.url).searchParams.has('dry')
  const apiKey = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('REMINDER_FROM')
  if (!dry && (!apiKey || !from)) return json({ error: 'RESEND_API_KEY or REMINDER_FROM not set' }, 503)

  const today = new Date().toISOString().slice(0, 10)
  const due = addDays(today, DAYS_AHEAD)

  const { data: switchedOn, error: e1 } = await sb.from('clients').select('owner_id, client, location, email').eq('auto_remind', true).neq('email', '')
  if (e1) return json({ error: e1.message }, 500)
  // Only technicians who confirmed their own email address can have us email others.
  const { data: confirmed, error: e0 } = await sb.from('confirmed_emails').select('user_id').in('user_id', [...new Set((switchedOn || []).map((c) => c.owner_id))])
  if (e0) return json({ error: e0.message }, 500)
  const okOwners = new Set((confirmed || []).map((c) => c.user_id))
  const clients = (switchedOn || []).filter((c) => okOwners.has(c.owner_id))
  if (!clients.length) return json({ due, sent: 0, note: 'no clients switched on' })

  const owners = [...new Set(clients.map((c) => c.owner_id))]
  const { data: certs, error: e2 } = await sb.from('certificates').select('owner_id, number, lang, fields, created_at').in('owner_id', owners)
  if (e2) return json({ error: e2.message }, 500)
  // Uploaded old certificates count too: their next-due date can be the latest one for a machine.
  const { data: ups } = await sb.from('uploaded_records').select('owner_id, client, location, machine, date, nextdue, old_number, created_at').in('owner_id', owners)
  // Language, technician and business for an upload: from that technician's newest issued record.
  const latestOf = new Map<string, { lang: string; fields: Record<string, string | undefined> }>()
  for (const c of [...(certs || [])].sort((a, b) => a.created_at.localeCompare(b.created_at))) latestOf.set(c.owner_id, c)
  const records = [
    ...(certs || []),
    ...(ups || []).map((u) => ({
      owner_id: u.owner_id, number: u.old_number || 'upload', lang: latestOf.get(u.owner_id)?.lang || 'en', created_at: u.created_at,
      fields: {
        client: u.client, location: u.location, machine: u.machine, date: u.date, nextdue: u.nextdue || '',
        tech: latestOf.get(u.owner_id)?.fields?.tech, business: latestOf.get(u.owner_id)?.fields?.business,
      },
    })),
  ]
  const { data: logged, error: e3 } = await sb.from('reminders').select('owner_id, machine_key').eq('channel', 'auto').eq('due', due)
  // Without the log we can't tell what was sent or hold the daily limit.
  if (e3) return json({ error: e3.message }, 500)
  // One run a day looks at one due date, so this is also today's count per technician.
  const sentToday = new Map<string, number>()
  for (const l of logged || []) sentToday.set(l.owner_id, (sentToday.get(l.owner_id) || 0) + 1)
  const done = new Set((logged || []).map((r) => `${r.owner_id}#${r.machine_key}`))
  const contact = new Map(clients.map((c) => [`${c.owner_id}#${clientKey(c.client, c.location)}`, c.email]))

  const techs = new Map<string, { email: string; paid: boolean }>()
  const techOf = async (id: string) => {
    if (!techs.has(id)) {
      const { data } = await sb.auth.admin.getUserById(id)
      techs.set(id, { email: data?.user?.email || '', paid: data?.user?.app_metadata?.paid === true })
    }
    return techs.get(id)!
  }

  // The recipient's stop link, or null if they asked us to stop (or we can't check).
  const recipientOf = async (email: string) => {
    if (!dry) await sb.from('reminder_recipients').upsert({ email }, { onConflict: 'email', ignoreDuplicates: true })
    const { data, error } = await sb.from('reminder_recipients').select('token, stopped_at').eq('email', email).maybeSingle()
    if (error || data?.stopped_at || (!dry && !data)) return null
    return { stopUrl: data ? `https://softservecert.com/unsubscribe?t=${data.token}` : '' }
  }

  const results: unknown[] = []
  for (const m of latestByMachine(records)) {
    if (m.fields.nextdue !== due) continue
    const to = contact.get(`${m.owner_id}#${clientKey(m.fields.client, m.fields.location)}`)
    const key = machineKey(m.fields)
    if (!to || done.has(`${m.owner_id}#${key}`)) continue
    const tech = await techOf(m.owner_id)
    const count = sentToday.get(m.owner_id) || 0
    if (count >= dailyLimit(tech.paid)) { results.push({ number: m.number, sent: false, error: 'daily limit' }); continue }
    const recipient = await recipientOf(to.trim().toLowerCase())
    if (!recipient) { results.push({ number: m.number, sent: false, error: 'recipient stopped reminders' }); continue }
    const { stopUrl } = recipient
    const msg = message(m.lang, m.fields, due, stopUrl)
    sentToday.set(m.owner_id, count + 1)
    if (dry) { results.push({ to, subject: msg.subject, number: m.number }); continue }
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': encodeURIComponent(`${m.owner_id}-${key}-${due}`).slice(0, 256) },
      body: JSON.stringify({ from, to, subject: msg.subject, text: msg.text, headers: { 'List-Unsubscribe': `<${stopUrl}>` }, ...(tech.email ? { reply_to: tech.email } : {}) }),
    })
    if (res.ok) {
      await sb.from('reminders').insert({ owner_id: m.owner_id, machine_key: key, due, channel: 'auto' })
      results.push({ number: m.number, sent: true })
    } else {
      results.push({ number: m.number, sent: false, status: res.status, error: await res.text() })
    }
  }
  return json({ due, dry, results })
})
