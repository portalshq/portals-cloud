import { describe, expect, it } from 'vitest'
import { getDarkVoidBoundaryCrossings } from '../../../public/saga-webgl-scroll.js'

describe('getDarkVoidBoundaryCrossings', () => {
  it('preserves enter and exit transitions when one fast downward scroll crosses both markers', () => {
    expect(getDarkVoidBoundaryCrossings(100, 900, 300, 700)).toEqual([
      { position: 300, active: true },
      { position: 700, active: false },
    ])
  })

  it('preserves enter and exit transitions when one fast upward scroll crosses both markers', () => {
    expect(getDarkVoidBoundaryCrossings(900, 100, 300, 700)).toEqual([
      { position: 700, active: true },
      { position: 300, active: false },
    ])
  })

  it('returns only the boundary crossed when scrolling through one edge', () => {
    expect(getDarkVoidBoundaryCrossings(100, 400, 300, 700)).toEqual([
      { position: 300, active: true },
    ])
    expect(getDarkVoidBoundaryCrossings(800, 600, 300, 700)).toEqual([
      { position: 700, active: true },
    ])
  })

  it('returns no crossings when the scroll position is unchanged or stays inside the interval', () => {
    expect(getDarkVoidBoundaryCrossings(400, 400, 300, 700)).toEqual([])
    expect(getDarkVoidBoundaryCrossings(400, 600, 300, 700)).toEqual([])
  })
})
