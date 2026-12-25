// Pure helpers for send-reminders, kept apart so they can be tested without Deno.
// Machine and client keys must match src/Records.jsx.
export const DAYS_AHEAD = 3

// Most emails one technician can send per day, so an account can't be used for spam.
export const dailyLimit = (paid: boolean) => (paid ? 200 : 10)

// Technicians type these values and we email them, so: one line, no links, not too long.
export const safe = (s?: string) =>
  (typeof s === 'string' ? s : '')
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ')
    .replace(/\b(?:[a-z][a-z0-9+.-]*:\/\/|www\.)\S+/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100)

const norm = (s?: string) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ')
export const machineKey = (f: Fields) => [f.client, f.location, f.machine].map(norm).join('|')
export const clientKey = (client?: string, location?: string) => [client, location].map(norm).join('|')

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

type Fields = { [k: string]: string | undefined }
type Cert = { owner_id: string; number: string; lang: string; fields: Fields; created_at: string }

// Each technician's machines, with only the newest record of each.
export function latestByMachine(certs: Cert[]) {
  const best = new Map<string, Cert>()
  for (const c of certs) {
    const f = c.fields || {}
    if (f.template === 'custom' || !f.client || !f.machine) continue
    const k = `${c.owner_id}#${machineKey(f)}`
    const cur = best.get(k)
    const newer = !cur || (f.date || '') > (cur.fields.date || '') || ((f.date || '') === (cur.fields.date || '') && c.created_at > cur.created_at)
    if (newer) best.set(k, c)
  }
  return [...best.values()]
}

const LOCALES: Record<string, string> = { en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE' }
const TEXT: Record<string, { subject: (m: string) => string; body: (a: Record<string, string>) => string; foot: (a: Record<string, string>) => string }> = {
  en: {
    subject: (m) => `Soft-serve machine cleaning due: ${m}`,
    body: (a) => `Hi ${a.client},\n\nyour soft-serve machine ${a.machine}${a.location ? ` at ${a.location}` : ''} is due for cleaning in ${DAYS_AHEAD} days (${a.date}). Reply to this email to book a time.`,
    foot: (a) => `${a.sign ? `${a.sign}\n\n` : ''}Sent ${a.who ? `for ${a.who} ` : ''}by SoftServeCert. Replies go straight to your technician.`,
  },
  es: {
    subject: (m) => `Limpieza de la máquina de helado: ${m}`,
    body: (a) => `Hola, ${a.client}:\n\nsu máquina de helado ${a.machine}${a.location ? ` en ${a.location}` : ''} necesita limpieza en ${DAYS_AHEAD} días (${a.date}). Responda a este correo para reservar una hora.`,
    foot: (a) => `${a.sign ? `${a.sign}\n\n` : ''}Enviado por SoftServeCert${a.who ? ` en nombre de ${a.who}` : ''}. Las respuestas llegan directamente a su técnico.`,
  },
  fr: {
    subject: (m) => `Nettoyage de la machine à glace : ${m}`,
    body: (a) => `Bonjour ${a.client},\n\nvotre machine à glace ${a.machine}${a.location ? ` à ${a.location}` : ''} doit être nettoyée dans ${DAYS_AHEAD} jours (${a.date}). Répondez à cet e-mail pour fixer un rendez-vous.`,
    foot: (a) => `${a.sign ? `${a.sign}\n\n` : ''}Envoyé par SoftServeCert${a.who ? ` pour ${a.who}` : ''}. Les réponses arrivent directement chez votre technicien.`,
  },
  de: {
    subject: (m) => `Reinigung der Softeismaschine fällig: ${m}`,
    body: (a) => `Guten Tag ${a.client},\n\nIhre Softeismaschine ${a.machine}${a.location ? ` in ${a.location}` : ''} ist in ${DAYS_AHEAD} Tagen zur Reinigung fällig (${a.date}). Antworten Sie auf diese E-Mail für einen Termin.`,
    foot: (a) => `${a.sign ? `${a.sign}\n\n` : ''}${a.who ? `Im Auftrag von ${a.who} gesendet` : 'Gesendet'} von SoftServeCert. Antworten gehen direkt an Ihren Techniker.`,
  },
}

const STOP: Record<string, string> = {
  en: 'Stop these emails',
  es: 'Dejar de recibir estos correos',
  fr: 'Ne plus recevoir ces e-mails',
  de: 'Keine E-Mails mehr erhalten',
}

export function message(lang: string, raw: Fields, due: string, stopUrl = '') {
  const f: Fields = {}
  for (const k of ['client', 'machine', 'location', 'tech', 'business']) f[k] = safe(raw[k])
  const t = TEXT[lang] || TEXT.en
  const date = new Date(`${due}T12:00:00Z`).toLocaleDateString(LOCALES[lang] || 'en-US', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
  const sign = [f.tech, f.business].filter(Boolean).join(', ')
  const who = f.business || f.tech || ''
  const a = { client: f.client || '', machine: f.machine || '', location: f.location || '', date, sign, who }
  return { subject: t.subject(a.machine), text: `${t.body(a)}\n\n${t.foot(a)}${stopUrl ? `\n\n${STOP[lang] || STOP.en}: ${stopUrl}` : ''}` }
}
