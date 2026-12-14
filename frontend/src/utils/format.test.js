import { describe, expect, it } from 'vitest'
import { formatCurrency } from './format.js'

describe('formatCurrency', () => {
  it('formats rupees with Indian digit grouping and two decimal places', () => {
    expect(formatCurrency(149000)).toBe('₹1,49,000.00')
  })

  it('formats a missing amount as zero rupees', () => {
    expect(formatCurrency(null)).toBe('₹0.00')
  })
})
