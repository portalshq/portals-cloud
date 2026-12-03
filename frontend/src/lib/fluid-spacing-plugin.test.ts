import { describe, expect, it } from 'vitest'

import { fluidClampValue, parseFluidRange } from './fluid-spacing-plugin.js'

describe('parseFluidRange', () => {
  it('parses positive [min,max] pairs', () => {
    expect(parseFluidRange('76,106')).toEqual({ min: 76, max: 106 })
  })

  it('parses negative values', () => {
    expect(parseFluidRange('-5,-10')).toEqual({ min: -5, max: -10 })
  })

  it('throws on malformed input', () => {
    expect(() => parseFluidRange('76')).toThrow(/Invalid fluid range/)
    expect(() => parseFluidRange('abc')).toThrow(/Invalid fluid range/)
    expect(() => parseFluidRange('')).toThrow(/Invalid fluid range/)
  })
})

describe('fluidClampValue', () => {
  it('reproduces the saga clamp for [76,106]', () => {
    expect(fluidClampValue('76,106')).toBe(
      'clamp(74.43px, calc(67.2557px + 2.24196vw), 124.65px)'
    )
  })

  it('reproduces the saga clamp for [30,52]', () => {
    expect(fluidClampValue('30,52')).toBe(
      'clamp(28.85px, calc(23.5886px + 1.6442vw), 65.68px)'
    )
  })

  it('reproduces the saga clamp for [32,40]', () => {
    expect(fluidClampValue('32,40')).toBe(
      'clamp(31.58px, calc(29.6671px + 0.59777vw), 44.97px)'
    )
  })

  it('reproduces the saga clamp for [16,40]', () => {
    expect(fluidClampValue('16,40')).toBe(
      'clamp(14.74px, calc(9px + 1.79375vw), 54.92px)'
    )
  })

  it('handles descending ranges like saga [32,24]', () => {
    expect(fluidClampValue('32,24')).toBe(
      'clamp(32.42px, calc(34.3329px + -0.59777vw), 19.03px)'
    )
  })

  it('handles negative ranges like saga inset [-5,-10]', () => {
    expect(fluidClampValue('-5,-10')).toBe(
      'clamp(-4.74px, calc(-3.5443px + -0.37366vw), -13.11px)'
    )
  })
})
