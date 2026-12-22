import { test, expect } from '@playwright/test'
import { STATES, PROVINCES, REGIONS, ruleFor, stateName, stepsFor, addDays, isProvince, otherStepLabel } from '../../src/stateRules.js'

test.describe('state cleaning rules', () => {
  test('all 50 states and DC are listed once', () => {
    expect(STATES).toHaveLength(51)
    expect(new Set(STATES.map(([code]) => code)).size).toBe(51)
    expect(stateName('NY')).toBe('New York')
  })

  test('Ohio: heat-treatment every 14 days, ordinary machines daily, with the rule cited', () => {
    const heat = ruleFor('OH', 'heat')!
    expect(heat).toMatchObject({ verified: true, days: 14, cite: 'Ohio Adm. Code 3717-1-08.1' })
    expect(heat.url).toMatch(/^https:\/\//)
    expect(ruleFor('OH', 'standard')!.days).toBe(1)
  })

  test('states without their own rule fall back to the FDA Food Code, unverified', () => {
    const tx = ruleFor('TX', 'heat')!
    expect(tx.verified).toBe(false)
    expect(tx.cite).toContain('4-602.11')
  })

  test('no state chosen means no rule', () => {
    expect(ruleFor('', 'heat')).toBeNull()
  })

  test('every state has a rule with a source link and a positive interval', () => {
    for (const [code] of STATES) {
      for (const type of ['heat', 'standard']) {
        const r = ruleFor(code, type)!
        expect(r, `${code} ${type}`).toBeTruthy()
        expect(r.days, `${code} ${type} days`).toBeGreaterThan(0)
        expect(r.url, `${code} ${type} url`).toMatch(/^https:\/\//)
      }
    }
  })

  test('Canadian provinces and territories are listed after the states, with no clashing codes', () => {
    expect(PROVINCES).toHaveLength(13)
    expect(new Set(REGIONS.map(([code]) => code)).size).toBe(64)
    expect(stateName('ON')).toBe('Ontario, Canada')
    expect(isProvince('QC')).toBe(true)
    expect(isProvince('CA')).toBe(false) // California
  })

  test('no Canadian rule says daily: Ontario leaves the date to the technician, Quebec uses MAPAQ numbers', () => {
    for (const [code] of PROVINCES) {
      for (const type of ['heat', 'standard']) {
        const r = ruleFor(code, type)!
        expect(r.country, code).toBe('CA')
        expect(r.days, `${code} ${type}`).not.toBe(1)
        expect(r.text).not.toMatch(/FDA|daily/i)
        expect(r.url).toMatch(/^https:\/\//)
      }
    }
    expect(ruleFor('ON', 'standard')).toMatchObject({ verified: true, days: null })
    expect(ruleFor('QC', 'standard')).toMatchObject({ verified: true, days: 3 })
    expect(ruleFor('QC', 'heat')).toMatchObject({ verified: true, days: 14 })
    expect(ruleFor('MB', 'standard')).toMatchObject({ verified: false, days: null })
  })

  test('the brush-clean timer step is only for heat-treatment machines', () => {
    expect(stepsFor('heat').map(([k]) => k)).toContain('brushTimer')
    expect(stepsFor('standard').map(([k]) => k)).not.toContain('brushTimer')
  })

  test('the "Other" step shows its text only when ticked', () => {
    expect(otherStepLabel({ steps: 'drained,other', stepsOther: ' New belt ' })).toBe('Other: New belt')
    expect(otherStepLabel({ steps: 'other' })).toBe('Other')
    expect(otherStepLabel({ steps: 'drained', stepsOther: 'New belt' })).toBe('')
  })

  test('addDays', () => {
    expect(addDays('2026-12-20', 14)).toBe('2027-01-03')
  })
})
