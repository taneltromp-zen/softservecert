// What a signed-in technician can and cannot do, and that one technician never
// sees another's data. These tests create users and rows, so they only run on
// a local or branch project (API_SERVICE_ROLE_KEY set, not production).
import { test, expect, expectDenied, writesOnly } from './support/fixtures'
import { env } from './support/env'

type Cert = { number: string; code: string; lang: string; fields: Record<string, unknown>; owner_id: string; created_at: string }

const FIELDS = { template: 'standard', business: 'API Test Co', client: 'Sweet Scoops', location: 'Main St 12', machine: 'Taylor C709', date: '2026-12-15', nextdue: '2026-12-29', tech: 'Alex Rivera' }

test.describe('certificates', () => {
  writesOnly()

  test('issuing gives a sequential number, a random 12-character code and the owner', async ({ tech }) => {
    const res = await tech.api.insert<Cert[]>('certificates', { lang: 'en', fields: FIELDS })
    expect(res.status).toBe(201)
    const [cert] = res.data
    expect(cert.number).toMatch(/^SSC-\d{4}-\d{4,}$/)
    expect(cert.number.slice(4, 8)).toBe(String(new Date().getUTCFullYear()))
    expect(cert.code).toMatch(/^[0-9A-F]{12}$/)
    expect(cert.owner_id).toBe(tech.id)
    expect(cert.fields).toEqual(FIELDS)

    const second = await tech.api.insert<Cert[]>('certificates', { lang: 'en', fields: FIELDS })
    expect(Number(second.data[0].number.slice(-4))).toBeGreaterThan(Number(cert.number.slice(-4)))
    expect(second.data[0].code).not.toBe(cert.code)
  })

  test('number, code and owner cannot be chosen by the technician', async ({ tech, otherTech }) => {
    expectDenied(await tech.api.insert('certificates', { lang: 'en', fields: FIELDS, number: 'SSC-2026-9999' }))
    expectDenied(await tech.api.insert('certificates', { lang: 'en', fields: FIELDS, code: 'AAAAAAAA' }))
    expectDenied(await tech.api.insert('certificates', { lang: 'en', fields: FIELDS, owner_id: otherTech.id }))
  })

  test('oversized or malformed fields are refused', async ({ tech }) => {
    for (const fields of [{ ...FIELDS, notes: 'x'.repeat(31_000) }, { ...FIELDS, signature: 'x'.repeat(540_000) }, ['not', 'an', 'object']]) {
      const res = await tech.api.insert('certificates', { lang: 'en', fields })
      expect(res.status).toBe(400)
      expect(res.error?.code).toBe('23514')
    }
  })

  test('requests sent at the same moment cannot pass the free limit', async ({ tech }) => {
    const all = await Promise.all(Array.from({ length: 12 }, () => tech.api.insert('certificates', { lang: 'en', fields: FIELDS })))
    expect(all.filter((r) => r.status === 201)).toHaveLength(5)
  })

  test('a QR image uploads and opens by its address, but the bucket cannot be listed', async ({ tech, anon }) => {
    const [cert] = (await tech.api.insert<Cert[]>('certificates', { lang: 'en', fields: FIELDS })).data
    const name = `${cert.number}-${cert.code}.png`
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
    const up = await tech.api.upload('certificate-qr', name, png, 'image/png')
    expect(up.status, JSON.stringify(up.error)).toBe(200)
    // The address the app and the verify page use.
    expect((await anon.request.get(`${env.url}/storage/v1/object/public/certificate-qr/${name}`)).status()).toBe(200)
    const list = await anon.list('certificate-qr')
    if (list.ok) expect(list.data).toEqual([])
  })

  test('only en, es, fr and de are accepted', async ({ tech }) => {
    const res = await tech.api.insert('certificates', { lang: 'it', fields: FIELDS })
    expect(res.status).toBe(400)
    expect(res.error?.code).toBe('23514')
  })

  test('an issued certificate cannot be changed or deleted', async ({ tech }) => {
    const [cert] = (await tech.api.insert<Cert[]>('certificates', { lang: 'en', fields: FIELDS })).data
    expectDenied(await tech.api.update('certificates', { number: `eq.${cert.number}` }, { fields: { ...FIELDS, client: 'Changed' } }))
    expectDenied(await tech.api.delete('certificates', { number: `eq.${cert.number}` }))
    const again = await tech.api.select<Cert[]>('certificates', { select: 'fields', number: `eq.${cert.number}` })
    expect(again.data[0].fields.client).toBe('Sweet Scoops')
  })

  test('a technician sees only their own certificates', async ({ tech, otherTech }) => {
    const [mine] = (await tech.api.insert<Cert[]>('certificates', { lang: 'en', fields: FIELDS })).data
    await otherTech.api.insert('certificates', { lang: 'de', fields: { ...FIELDS, client: 'Eiscafé' } })
    const seen = await tech.api.select<Cert[]>('certificates', { select: 'number,owner_id' })
    expect(seen.status).toBe(200)
    expect(seen.data.map((c) => c.owner_id)).toEqual(seen.data.map(() => tech.id))
    expect(seen.data.map((c) => c.number)).toContain(mine.number)
    const theirs = await otherTech.api.select<Cert[]>('certificates', { select: 'number', number: `eq.${mine.number}` })
    expect(theirs.data).toEqual([])
  })

  test('anyone can verify with the number and code, and only with both', async ({ tech, anon }) => {
    const [cert] = (await tech.api.insert<Cert[]>('certificates', { lang: 'en', fields: FIELDS })).data
    const found = await anon.rpc<Cert[]>('verify_certificate', { p_number: cert.number, p_code: cert.code })
    expect(found.status).toBe(200)
    expect(found.data).toHaveLength(1)
    expect(found.data[0]).toMatchObject({ number: cert.number, lang: 'en', fields: FIELDS })
    // Never exposes the code or the owner.
    expect(Object.keys(found.data[0]).sort()).toEqual(['created_at', 'fields', 'lang', 'number'])

    // As typed from paper: lower case, stray spaces.
    const typed = await anon.rpc<Cert[]>('verify_certificate', { p_number: ` ${cert.number.toLowerCase()} `, p_code: cert.code.toLowerCase() })
    expect(typed.data).toHaveLength(1)

    const wrong = await anon.rpc('verify_certificate', { p_number: cert.number, p_code: cert.code === 'AAAAAAAA' ? 'BBBBBBBB' : 'AAAAAAAA' })
    expect(wrong.data).toEqual([])
  })
})

test.describe('confirming the email before the first certificate', () => {
  writesOnly()

  test('a password sign-up cannot issue until the email link is opened, then can everywhere', async ({ admin }) => {
    const user = await admin.createUser('unconfirmed', { confirmed: false })
    const row = { lang: 'en', fields: FIELDS }
    const refused = await user.api.insert('certificates', row)
    expect(refused.status).toBe(400)
    expect(refused.error?.message).toContain('Email not confirmed')
    expect((await user.api.rpc<boolean>('confirm_my_email')).data).toBe(false)
    // Nobody can mark themselves as confirmed.
    expectDenied(await user.api.insert('confirmed_emails', { user_id: user.id }))

    const fromLink = await admin.openEmailLink(user)
    expect((await fromLink.rpc<boolean>('confirm_my_email')).data).toBe(true)
    // The older password session counts now too.
    expect((await user.api.insert('certificates', row)).status).toBe(201)
  })

  test('a session from the email link can issue straight away', async ({ admin }) => {
    const user = await admin.createUser('link', { confirmed: false })
    const fromLink = await admin.openEmailLink(user)
    expect((await fromLink.insert('certificates', { lang: 'en', fields: FIELDS })).status).toBe(201)
  })
})

test.describe('clients and reminders', () => {
  writesOnly()

  test('client contacts upsert by client and location, and stay private', async ({ tech, otherTech }) => {
    const row = { owner_id: tech.id, client: 'Sweet Scoops', location: 'Main St 12', email: 'a@example.test', phone: '+16145550100', auto_remind: false }
    const first = await tech.api.insert('clients', row, { upsertOn: 'owner_id,client,location' })
    expect(first.status).toBe(201)
    const second = await tech.api.insert('clients', { ...row, email: 'b@example.test', auto_remind: true }, { upsertOn: 'owner_id,client,location' })
    // PostgREST answers 200 when an upsert updated the existing row instead of adding one.
    expect(second.status).toBe(200)
    const mine = await tech.api.select<{ email: string; auto_remind: boolean }[]>('clients', { select: 'email,auto_remind' })
    expect(mine.data).toEqual([{ email: 'b@example.test', auto_remind: true }])

    expect((await otherTech.api.select('clients')).data).toEqual([])
    // Writing into someone else's account is refused by row-level security.
    const intrude = await otherTech.api.insert('clients', { ...row, owner_id: tech.id, client: 'Intruder' })
    expect(intrude.ok).toBe(false)
    expect(intrude.error?.code).toBe('42501')
  })

  test('reminders log only known channels, and the owner is set by the database', async ({ tech, otherTech }) => {
    const ok = await tech.api.insert<{ owner_id: string }[]>('reminders', { machine_key: 'sweet scoops|main st 12|taylor c709', due: '2026-12-29', channel: 'sms' }, { select: 'owner_id' })
    expect(ok.status).toBe(201)
    expect(ok.data[0].owner_id).toBe(tech.id)

    const bad = await tech.api.insert('reminders', { machine_key: 'x', due: '2026-12-29', channel: 'pigeon' })
    expect(bad.status).toBe(400)
    expect(bad.error?.code).toBe('23514')

    expectDenied(await tech.api.insert('reminders', { machine_key: 'x', due: '2026-12-29', channel: 'sms', owner_id: otherTech.id }))
    expect((await otherTech.api.select('reminders')).data).toEqual([])
  })
})

test.describe('old certificate uploads', () => {
  writesOnly()

  const pdf = Buffer.from('%PDF-1.4\n% api test\n')

  test('files go only into the technician\'s own folder and only they can read them', async ({ tech, otherTech }) => {
    const path = `${tech.id}/${crypto.randomUUID()}.pdf`
    const up = await tech.api.upload('old-certificates', path, pdf)
    expect(up.status, JSON.stringify(up.error)).toBe(200)

    const intoOther = await tech.api.upload('old-certificates', `${otherTech.id}/${crypto.randomUUID()}.pdf`, pdf)
    expect(intoOther.ok).toBe(false)

    expect((await tech.api.download('old-certificates', path)).ok()).toBe(true)
    expect((await otherTech.api.download('old-certificates', path)).ok()).toBe(false)
    expect((await tech.api.signedUrl('old-certificates', path)).data.signedURL).toContain('token=')
    expect((await otherTech.api.signedUrl('old-certificates', path)).ok).toBe(false)

    const row = await tech.api.insert<{ id: string; owner_id: string }[]>('uploaded_records', {
      client: 'Sweet Scoops', machine: 'Taylor C709', date: '2026-01-10', nextdue: '2026-01-24', file_path: path, file_name: 'old.pdf', mime: 'application/pdf', size: pdf.length,
    })
    expect(row.status).toBe(201)
    expect(row.data[0].owner_id).toBe(tech.id)
    expect((await otherTech.api.select('uploaded_records')).data).toEqual([])
    expect((await otherTech.api.delete('uploaded_records', { id: `eq.${row.data[0].id}` })).data).toEqual([])

    expect((await tech.api.delete('uploaded_records', { id: `eq.${row.data[0].id}` })).data).toHaveLength(1)
    expect((await tech.api.removeFiles('old-certificates', [path])).ok).toBe(true)
  })

  test('the bucket refuses file types other than PDF and images', async ({ tech }) => {
    const res = await tech.api.upload('old-certificates', `${tech.id}/${crypto.randomUUID()}.html`, Buffer.from('<script>1</script>'), 'text/html')
    expect(res.ok).toBe(false)
  })
})

test.describe('send-reminders dry run', () => {
  writesOnly()
  test.skip(!process.env.API_CRON_SECRET, 'Set API_CRON_SECRET (vault secret reminders_cron_secret) to run.')

  test('lists the client whose machine is due in 3 days, without sending', async ({ tech, anon }) => {
    const due = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
    const client = `Dry Run ${crypto.randomUUID().slice(0, 6)}`
    await tech.api.insert('certificates', { lang: 'en', fields: { ...FIELDS, client, nextdue: due } })
    await tech.api.insert('clients', { owner_id: tech.id, client, location: FIELDS.location, email: 'dry@example.test', auto_remind: true }, { upsertOn: 'owner_id,client,location' })
    // A switched-off client gets nothing.
    await tech.api.insert('certificates', { lang: 'en', fields: { ...FIELDS, client: `${client} off`, nextdue: due } })
    await tech.api.insert('clients', { owner_id: tech.id, client: `${client} off`, location: FIELDS.location, email: 'off@example.test', auto_remind: false })

    const res = await anon.fn('send-reminders', { headers: { 'x-cron-secret': process.env.API_CRON_SECRET! }, query: { dry: '1' } })
    expect(res.status, JSON.stringify(res.error)).toBe(200)
    const body = res.data as { due: string; dry: boolean; results: { to: string; subject: string }[] }
    expect(body).toMatchObject({ due, dry: true })
    expect(body.results).toContainEqual(expect.objectContaining({ to: 'dry@example.test', subject: `Soft-serve machine cleaning due: ${FIELDS.machine}` }))
    expect(body.results.map((r) => r.to)).not.toContain('off@example.test')
    // Dry runs log nothing.
    expect((await tech.api.select('reminders')).data).toEqual([])
  })
})

test.describe('stopping reminder emails', () => {
  writesOnly()

  test('the list is private, and an unknown token stops nothing', async ({ anon, tech }) => {
    for (const api of [anon, tech.api]) {
      expectDenied(await api.select('reminder_recipients'))
      expectDenied(await api.insert('reminder_recipients', { email: 'x@example.test' }))
    }
    const res = await anon.rpc<boolean>('stop_reminders', { p_token: crypto.randomUUID() })
    expect(res.status).toBe(200)
    expect(res.data).toBe(false)
  })
})

test.describe('form step totals', () => {
  writesOnly()

  test('anyone can add to a known step, and nobody can read or write the totals', async ({ anon, tech }) => {
    expect((await anon.rpc('count_form_step', { p_step: 'seen', p_phone: true })).status).toBe(204)
    expect((await tech.api.rpc('count_form_step', { p_step: 'not-a-step', p_phone: true })).status).toBe(204)
    for (const api of [anon, tech.api]) {
      expectDenied(await api.select('form_step_counts'))
      expectDenied(await api.insert('form_step_counts', { step: 'seen', phone: true, total: 99 }))
    }
  })
})
