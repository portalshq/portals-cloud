import {createHash} from 'node:crypto'
import {expect, it} from 'vitest'
import {channelApplicationBundleSchema, githubBundleReferenceSchema, verifyBundleFiles} from './bundle'

const files = new Map([
  ['client/watch.js', Buffer.from('export function mountChannel() {}')],
  ['server/main.mjs', Buffer.from('export {}')],
  ['channel-registry.json', Buffer.from('{}')],
])
const manifest = {
  schemaVersion: 1, compilerVersion: '1.0.0', runtime: 'node22', programVersion: 1,
  programId: '3989b630-3e65-43d7-8b27-388b459c215d',
  clientEntry: 'client/watch.js', serverEntry: 'server/main.mjs', registryPath: 'channel-registry.json',
  capabilityBindings: ['VIDEO_PLAYBACK'],
  files: [...files].map(([path, bytes]) => ({path, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')})),
}

it('verifies exact artifact membership and content', () => {
  expect(verifyBundleFiles(manifest, files)).toEqual(manifest)
  expect(() => verifyBundleFiles(manifest, new Map())).toThrow('file count')
  const substituted = new Map(files).set('server/main.mjs', Buffer.from('EXPORT {}'))
  expect(() => verifyBundleFiles(manifest, substituted)).toThrow('server/main.mjs')
})

it('rejects path escapes, duplicate paths, invalid entrypoints, oversized bundles, and inline secret fields', () => {
  const valid = (candidate: unknown) => channelApplicationBundleSchema.safeParse(candidate).success
  expect(valid({...manifest, files: [...manifest.files, {...manifest.files[0], path: '../outside.js'}]})).toBe(false)
  expect(valid({...manifest, files: [...manifest.files, {...manifest.files[0], path: 'Client/Watch.js'}]})).toBe(false)
  expect(valid({...manifest, clientEntry: manifest.serverEntry})).toBe(false)
  expect(valid({...manifest, files: [...manifest.files, ...Array.from({length: 4}, (_, i) => ({...manifest.files[0], path: `asset-${i}`, bytes: 32 * 1024 * 1024}))]})).toBe(false)
  expect(valid({...manifest, secrets: {API_KEY: 'value'}})).toBe(false)
})

it('requires a GitHub commit and digest rather than a mutable branch or URL', () => {
  const reference = {repositoryId: '123', repository: 'portals/program-1', commit: 'a'.repeat(40), bundleSha256: 'b'.repeat(64)}
  expect(githubBundleReferenceSchema.parse(reference)).toEqual(reference)
  expect(githubBundleReferenceSchema.safeParse({...reference, commit: 'main'}).success).toBe(false)
})
