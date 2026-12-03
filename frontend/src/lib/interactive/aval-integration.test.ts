import { open, stat } from 'node:fs/promises'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  configuredHeroAvalSources,
  HERO_AVAL_SOURCES,
} from '@/components/interactive/heroMediaConfig'

const AVAL_HEADER_BYTES = 64

describe('homepage AVAL assets', () => {
  it('configures at least one compiled codec', () => {
    expect(configuredHeroAvalSources()).toEqual(HERO_AVAL_SOURCES)
    expect(Object.keys(HERO_AVAL_SOURCES).length).toBeGreaterThan(0)
  })

  it.each(Object.entries(HERO_AVAL_SOURCES))(
    'publishes a valid %s AVAL header',
    async (_codec, source) => {
      const assetPath = path.join(process.cwd(), 'public', source.slice(1))
      const assetStat = await stat(assetPath)
      const file = await open(assetPath, 'r')
      const header = Buffer.alloc(AVAL_HEADER_BYTES)

      try {
        await file.read({ buffer: header, position: 0 })
      } finally {
        await file.close()
      }

      expect(header.subarray(0, 4).toString('ascii')).toBe('AVLF')
      expect(header.readUInt16LE(8)).toBe(1)
      expect(header.readUInt16LE(10)).toBe(1)
      expect(header.readUInt32LE(12)).toBe(AVAL_HEADER_BYTES)
      expect(Number(header.readBigUInt64LE(24))).toBe(assetStat.size)
    },
  )
})
