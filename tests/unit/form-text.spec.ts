import { test, expect } from '@playwright/test'
import { FORM_ERRORS, FORM_TEXT, wrongDates } from '../../src/formText.js'

test('dates that cannot be true are found; the same day is fine', () => {
  const today = '2026-12-25'
  expect(wrongDates({ date: today, nextdue: today, heatCycle: today }, today)).toEqual([])
  expect(wrongDates({ date: '2026-12-26', nextdue: '2026-12-25', heatCycle: '2026-12-26' }, today)).toEqual(['date', 'nextdue', 'heatCycle'])
  expect(wrongDates({ date: '', nextdue: '2026-01-01', heatCycle: 'unknown' }, today)).toEqual([])
})

test('every language has the form text it needs', () => {
  const needed = ['client', 'location', 'machine', 'date', 'sanitizer', 'concentration', 'contact', 'temp', 'visual', 'business', 'tech'] as const
  for (const lang of ['en', 'es', 'fr', 'de'] as const) {
    for (const k of needed) expect(FORM_ERRORS[lang][k], `${lang} ${k}`).toBeTruthy()
    for (const k of ['date', 'nextdue'] as const) expect(FORM_ERRORS[lang].wrong[k], `${lang} ${k}`).toBeTruthy()
    for (const k of ['required', 'askCustom', 'toCustom', 'toStandard', 'freeStart', 'cleared', 'undo'] as const) expect(FORM_TEXT[lang][k], `${lang} ${k}`).toBeTruthy()
  }
})
