import { describe, expect, it } from 'vitest'
import {
  fmtNumber,
  fmtPct,
  fmtDelta,
  timeAgo,
  SEVERITY_META,
  STATUS_META,
  avatarHue,
} from '@/lib/format'

describe('format utils', () => {
  it('formats numbers with thousands separators', () => {
    expect(fmtNumber(13804)).toBe('13,804')
    expect(fmtNumber(0)).toBe('0')
    expect(fmtNumber(1234567.5)).toBe('1,234,567.5')
  })

  it('formats percentages', () => {
    expect(fmtPct(0.0312)).toMatch(/3\.1/)
    expect(fmtPct(1)).toMatch(/100/)
  })

  it('formats delta with sign and percent', () => {
    expect(fmtDelta(0.032)).toContain('+')
    expect(fmtDelta(-0.05)).toContain('-')
    expect(fmtDelta(-0.05)).toMatch(/-5\.0%/)
  })

  it('provides severity and status metadata with labels and colors', () => {
    expect(SEVERITY_META.critical.label).toMatch(/严重|critical/i)
    expect(STATUS_META.open.label).toMatch(/待处理|open/i)
    expect(SEVERITY_META.critical.color).toBeTruthy()
    expect(STATUS_META.resolved.color).toBeTruthy()
  })

  it('formats relative time in Chinese', () => {
    expect(timeAgo(new Date().toISOString())).toMatch(/刚刚|秒/)
    const past = new Date(Date.now() - 5 * 60 * 1000).toISOString()
    expect(timeAgo(past)).toMatch(/分钟/)
  })

  it('avatar hue is deterministic and in range', () => {
    expect(avatarHue('admin')).toBe(avatarHue('admin'))
    const hues = Array.from({ length: 20 }, (_, i) => avatarHue(`user-${i}`))
    for (const h of hues) {
      expect(h).toBeGreaterThanOrEqual(0)
      expect(h).toBeLessThan(360)
    }
  })
})
