import { test, expect } from '@playwright/test'
import { DAYS_AHEAD, addDays, clientKey, machineKey, latestByMachine, message } from '../../supabase/functions/send-reminders/logic.ts'

const cert = (owner: string, fields: Record<string, string>, created = '2026-12-01T10:00:00Z', number = 'SSC-2026-0001') =>
  ({ owner_id: owner, number, lang: 'en', fields, created_at: created })

test.describe('send-reminders logic', () => {
  test('emails go out 3 days ahead', () => {
    expect(DAYS_AHEAD).toBe(3)
  })

  test('addDays crosses months, years and leap days', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2028-02-27', 2)).toBe('2028-02-29')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  test('keys ignore case and extra spaces, so typing differences are one machine', () => {
    expect(machineKey({ client: ' Sweet  Scoops', location: 'Main St 12 ', machine: 'TAYLOR c709' }))
      .toBe(machineKey({ client: 'sweet scoops', location: 'main st 12', machine: 'Taylor C709' }))
    expect(machineKey({ client: 'A', machine: 'M' })).toBe('a||m')
    expect(clientKey('Sweet Scoops', undefined)).toBe('sweet scoops|')
  })

  test('latestByMachine keeps the newest visit per technician and machine', () => {
    const list = latestByMachine([
      cert('t1', { client: 'A', machine: 'M1', date: '2026-11-01', nextdue: '2026-11-15' }, '2026-11-01T10:00:00Z', 'old'),
      cert('t1', { client: 'a ', machine: 'm1', date: '2026-12-01', nextdue: '2026-12-15' }, '2026-12-01T10:00:00Z', 'new'),
      // Same day: the one saved later wins.
      cert('t1', { client: 'B', machine: 'M2', date: '2026-12-01' }, '2026-12-01T08:00:00Z', 'b-early'),
      cert('t1', { client: 'B', machine: 'M2', date: '2026-12-01' }, '2026-12-01T09:00:00Z', 'b-late'),
      // Another technician's identical machine is separate.
      cert('t2', { client: 'A', machine: 'M1', date: '2026-10-01' }, '2026-10-01T10:00:00Z', 't2'),
      // Skipped: built-from-scratch forms and records without client or machine.
      cert('t1', { template: 'custom', client: 'C', machine: 'M3', date: '2026-12-02' }),
      cert('t1', { client: 'D', date: '2026-12-02' }),
    ])
    expect(list.map((c) => c.number).sort()).toEqual(['b-late', 'new', 't2'])
  })

  test('message is in the record\'s language and signed by the technician', () => {
    const f = { client: 'Sweet Scoops', machine: 'Taylor C709', location: 'Main St 12', tech: 'Alex Rivera', business: 'CleanSwirl' }
    const en = message('en', f, '2026-12-29')
    expect(en.subject).toBe('Soft-serve machine cleaning due: Taylor C709')
    expect(en.text).toContain('Hi Sweet Scoops,')
    expect(en.text).toContain('at Main St 12 is due for cleaning in 3 days (Tuesday, December 29)')
    expect(en.text).toContain('Alex Rivera, CleanSwirl')
    expect(en.text).toContain('Sent for CleanSwirl by SoftServeCert')

    expect(message('de', f, '2026-12-29').text).toContain('Dienstag, 29. Dezember')
    expect(message('es', f, '2026-12-29').subject).toMatch(/^Limpieza/)
    expect(message('fr', f, '2026-12-29').subject).toMatch(/^Nettoyage/)
    // Unknown language falls back to English.
    expect(message('it', f, '2026-12-29').subject).toBe(en.subject)
  })

  test('message leaves out a missing location and signature cleanly', () => {
    const { text } = message('en', { client: 'A', machine: 'M' }, '2026-12-29')
    expect(text).not.toContain(' at ')
    expect(text).not.toContain('undefined')
    expect(text).toContain('Sent by SoftServeCert')
  })
})
