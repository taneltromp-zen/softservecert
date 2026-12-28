// Read-only checks of what anyone on the internet can reach with the
// publishable key. They create nothing, so they are safe against production.
import { test, expect, expectDenied } from './support/fixtures'

const PRIVATE_TABLES = ['certificates', 'clients', 'reminders', 'uploaded_records']

test.describe('anonymous access', () => {
  for (const table of PRIVATE_TABLES) {
    test(`cannot read ${table}`, async ({ anon }) => {
      expectDenied(await anon.select(table, { select: '*', limit: '1' }))
    })
  }

  test('cannot create a certificate', async ({ anon }) => {
    expectDenied(await anon.insert('certificates', { lang: 'en', fields: { client: 'api-test' } }))
  })

  test('cannot create clients or reminders', async ({ anon }) => {
    expectDenied(await anon.insert('clients', { client: 'api-test' }))
    expectDenied(await anon.insert('reminders', { machine_key: 'x', due: '2026-12-31', channel: 'sms' }))
  })

  test('cannot call the cron secret check', async ({ anon }) => {
    const res = await anon.rpc('reminders_cron_ok', { p_secret: 'guess' })
    expect(res.ok).toBe(false)
    expect([401, 403, 404]).toContain(res.status)
  })

  test('cannot list the QR codes: their file names contain the verification codes', async ({ anon }) => {
    const list = await anon.list('certificate-qr')
    if (list.ok) expect(list.data).toEqual([])
  })

  test('cannot list or read the private old-certificates bucket', async ({ anon }) => {
    const list = await anon.list('old-certificates')
    // Either refused, or an empty list: never someone's files.
    if (list.ok) expect(list.data).toEqual([])
    const file = await anon.download('old-certificates', '00000000-0000-0000-0000-000000000000/x.pdf')
    expect(file.ok()).toBe(false)
  })
})

test.describe('verify_certificate (public lookup)', () => {
  test('an unknown number and code return no rows', async ({ anon }) => {
    const res = await anon.rpc('verify_certificate', { p_number: 'SSC-1999-0001', p_code: 'ZZZZZZZZ' })
    expect(res.status).toBe(200)
    expect(res.data).toEqual([])
  })

  test('the home-page sample is not a database record', async ({ anon }) => {
    const res = await anon.rpc('verify_certificate', { p_number: 'SSC-DEMO-0042', p_code: '' })
    expect(res.data).toEqual([])
  })

  test('wildcards and injection in the code match nothing', async ({ anon }) => {
    for (const p_code of ['%', '*', "' or '1'='1", '']) {
      const res = await anon.rpc('verify_certificate', { p_number: 'SSC-2026-0001', p_code })
      expect(res.status, p_code).toBe(200)
      expect(res.data, p_code).toEqual([])
    }
  })

  test('both arguments are required', async ({ anon }) => {
    const res = await anon.rpc('verify_certificate', { p_number: 'SSC-2026-0001' })
    expect(res.ok).toBe(false)
  })
})

test.describe('send-reminders Edge Function', () => {
  test('refuses a call without the cron secret', async ({ anon }) => {
    const res = await anon.fn('send-reminders')
    expect(res.status).toBe(403)
    expect(res.error).toEqual({ error: 'forbidden' })
  })

  test('refuses a wrong cron secret, also for a dry run', async ({ anon }) => {
    const res = await anon.fn('send-reminders', { headers: { 'x-cron-secret': 'not-the-secret' }, query: { dry: '1' } })
    expect(res.status).toBe(403)
  })
})

test.describe('auth', () => {
  test('email sign-in is switched on', async ({ anon }) => {
    const res = await anon.authSettings()
    expect(res.status).toBe(200)
    expect((res.data as { external: Record<string, boolean> }).external.email).toBe(true)
  })
})
