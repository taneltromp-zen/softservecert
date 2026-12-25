import { test, expect } from '@playwright/test'
import { STATES, PROVINCES, REGIONS, ruleFor, stateName, stepsFor, addDays, isProvince, otherStepLabel, basisOptions, defaultBasis, intervalLimit } from '../../src/stateRules.js'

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
    expect(new Set(REGIONS.map(([code]) => code)).size).toBe(65) // 51 + 13 + outside both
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

  test('only an official text that gives a number is offered as the basis', () => {
    const withRule = REGIONS.map(([c]) => c).filter((c) => basisOptions(c, 'heat').includes('rule'))
    expect(withRule).toEqual(['OH', 'PA'])
    expect(basisOptions('QC', 'heat')[0]).toBe('guidance')
    expect(basisOptions('TX', 'heat')).toEqual(['manual', 'approval', 'nsf'])
    for (const [code, type] of [['OH', 'standard'], ['VT', 'heat'], ['ZZ', 'heat'], ['', 'heat']]) expect(basisOptions(code, type)).toEqual([])
  })

  test('an approval does not follow the machine into another state', () => {
    expect(defaultBasis('OH', 'heat', 'manual')).toBe('rule')
    expect(defaultBasis('TX', 'heat', 'manual')).toBe('manual')
    expect(defaultBasis('TX', 'heat', 'approval')).toBe('')
    expect(defaultBasis('TX', 'heat', 'rule')).toBe('')
  })

  test('interval limits and what lifts them', () => {
    expect(intervalLimit('OH', 'heat', 'rule')).toBe(14)
    expect(intervalLimit('OH', 'heat', 'nsf')).toBeNull()
    expect(intervalLimit('PA', 'heat', 'nsf')).toBe(14)
    expect(intervalLimit('PA', 'heat', 'approval')).toBeNull()
    expect(intervalLimit('TX', 'heat', 'manual')).toBe(14)
    expect(intervalLimit('CT', 'heat', 'manual')).toBeNull()
    expect(intervalLimit('ON', 'heat', 'manual')).toBeNull()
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
