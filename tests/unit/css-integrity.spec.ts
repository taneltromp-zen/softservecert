import { test, expect } from '@playwright/test'
import { readFileSync } from 'fs'
import { join } from 'path'

test.describe('CSS integrity', () => {
  test('index.css is a full stylesheet, not a placeholder', () => {
    const css = readFileSync(join(process.cwd(), 'src/index.css'), 'utf8')
    expect(css.length).toBeGreaterThan(10000)
    expect(css).toContain('@import')
    expect(css).toContain(':root')
    expect(css).toContain('--steel')
    expect(css).toContain('.eyebrow')
    expect(css).not.toContain('PLACEHOLDER')
    // Eyebrow should not be forced uppercase
    const eyebrow = css.split('.eyebrow {')[1]?.split('}')[0] || ''
    expect(eyebrow).not.toContain('text-transform: uppercase')
  })
})
