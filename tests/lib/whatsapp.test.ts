import { describe, it, expect } from 'vitest'
import { normalizePhone, clickToChatLink } from '@/lib/whatsapp'

describe('normalizePhone', () => {
  it('handles common Indian formats', () => {
    expect(normalizePhone('98765 43210')).toBe('919876543210')
    expect(normalizePhone('+91 98765-43210')).toBe('919876543210')
    expect(normalizePhone('09876543210')).toBe('919876543210')
    expect(normalizePhone('919876543210')).toBe('919876543210')
    expect(normalizePhone('0091 9876543210')).toBe('919876543210')
  })
  it('keeps other countries when a + is given', () => {
    expect(normalizePhone('+1 415 555 0172')).toBe('14155550172')
    expect(normalizePhone('+44 7700 900123')).toBe('447700900123')
  })
  it('rejects junk and landline-looking numbers', () => {
    expect(normalizePhone('')).toBeNull()
    expect(normalizePhone(null)).toBeNull()
    expect(normalizePhone('12345')).toBeNull()
    expect(normalizePhone('2212345678')).toBeNull()
  })
  it('builds a click-to-chat link', () => {
    expect(clickToChatLink('98765 43210', 'Hi there')).toBe('https://wa.me/919876543210?text=Hi%20there')
  })
})
