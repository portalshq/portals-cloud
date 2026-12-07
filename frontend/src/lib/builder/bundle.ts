import {createHash} from 'node:crypto'
import {z} from 'zod'
import {idSchema} from './spec'

const sha256 = z.string().regex(/^[0-9a-f]{64}$/)
const path = z.string().max(240).regex(/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*(\/[a-zA-Z0-9_-][a-zA-Z0-9_.-]*)*$/)
const maxFileBytes = 32 * 1024 * 1024
const maxBundleBytes = 128 * 1024 * 1024
const blob = z.object({path, sha256, bytes: z.number().int().min(1).max(maxFileBytes)}).strict()

export const channelApplicationBundleSchema = z.object({
  schemaVersion: z.literal(1),
  programId: idSchema,
  programVersion: z.number().int().positive(),
  compilerVersion: z.string().regex(/^[0-9]+\.[0-9]+\.[0-9]+$/),
  runtime: z.literal('node22'),
  clientEntry: path,
  serverEntry: path,
  registryPath: path,
  capabilityBindings: z.array(z.string().regex(/^[A-Z][A-Z0-9_]{0,79}$/)).max(64),
  files: z.array(blob).min(3).max(512),
}).strict().superRefine((bundle, ctx) => {
  const paths = new Set(bundle.files.map(file => file.path.toLowerCase()))
  const entries = [bundle.clientEntry, bundle.serverEntry, bundle.registryPath]
  if (paths.size !== bundle.files.length || new Set(entries).size !== entries.length ||
      entries.some(entry => !bundle.files.some(file => file.path === entry))) {
    ctx.addIssue({code: 'custom', path: ['files'], message: 'Bundle paths must be unique and contain each entrypoint.'})
  }
  if (!bundle.clientEntry.endsWith('.js') || !bundle.serverEntry.endsWith('.mjs') || !bundle.registryPath.endsWith('.json')) {
    ctx.addIssue({code: 'custom', path: ['files'], message: 'Expected a JS client, ESM server, and JSON channel registry.'})
  }
  if (bundle.files.reduce((sum, file) => sum + file.bytes, 0) > maxBundleBytes) {
    ctx.addIssue({code: 'custom', path: ['files'], message: 'Bundle exceeds the size limit.'})
  }
})

export type ChannelApplicationBundle = z.infer<typeof channelApplicationBundleSchema>

export const githubBundleReferenceSchema = z.object({
  repositoryId: z.string().regex(/^[1-9][0-9]{0,29}$/),
  repository: z.string().regex(/^[a-zA-Z0-9-]{1,39}\/[a-zA-Z0-9_.-]{1,100}$/),
  commit: z.string().regex(/^[0-9a-f]{40}$/),
  bundleSha256: sha256,
}).strict()

export function verifyBundleFiles(manifest: unknown, files: ReadonlyMap<string, Uint8Array>) {
  const bundle = channelApplicationBundleSchema.parse(manifest)
  if (files.size !== bundle.files.length) throw new Error('Bundle file count does not match its manifest.')
  for (const file of bundle.files) {
    const bytes = files.get(file.path)
    if (bytes?.byteLength !== file.bytes || createHash('sha256').update(bytes).digest('hex') !== file.sha256) {
      throw new Error(`Bundle file does not match its manifest: ${file.path}`)
    }
  }
  return bundle
}
