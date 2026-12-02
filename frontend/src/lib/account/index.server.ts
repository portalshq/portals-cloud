import 'server-only'
import {randomUUID} from 'node:crypto'
import {decryptJson, encryptJson} from '@/lib/leads/crypto'
import {leadPool, leadsDryRun} from '@/lib/leads/store'
import {createLazyGateway} from './gateway'
import {createLiveGateway, liveGatewayConfigFromEnv} from './gateway-live'
import {AccountService} from './service'
import {MemoryAccountStore, PgAccountStore, type AccountStore} from './store'
import {AccountError} from './types'

const globalForAccount = globalThis as typeof globalThis & {
  portalsAccountService?: AccountService
  portalsAccountMemoryStore?: MemoryAccountStore
}

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) throw new AccountError('unavailable', `${name} is required for account authorization.`)
  return value
}

function accountStore(): AccountStore {
  if (leadsDryRun()) return (globalForAccount.portalsAccountMemoryStore ??= new MemoryAccountStore())
  return new PgAccountStore(leadPool())
}

/** Process-wide account service wired to the configured database and gateway. */
export function accountService(): AccountService {
  return (globalForAccount.portalsAccountService ??= new AccountService({
    store: accountStore(),
    gateway: createLazyGateway(() => createLiveGateway(liveGatewayConfigFromEnv())),
    now: () => new Date(),
    randomId: randomUUID,
    encrypt: encryptJson,
    decrypt: decryptJson,
    platformApiKey: () => requiredEnv('PLATFORM_SERVICE_ACCOUNT_API_KEY'),
    platformSubjectId: () => requiredEnv('PLATFORM_SERVICE_ACCOUNT_ID'),
    log: (event, fields) => console.debug('[account]', event, fields ?? {}),
  }))
}

/**
 * Converge gateway repository relationships for an account after membership
 * changed. Fire-and-forget: failures are logged and retried by the next
 * reconcile trigger, never thrown into the calling request.
 */
export function scheduleAccessReconcile(accountId: string): void {
  Promise.resolve()
    .then(() => accountService().reconcileAccess(accountId))
    .catch((error: unknown) => {
      console.error('[account] scheduled access reconcile failed', {
        accountId,
        error: error instanceof Error ? error.message : 'unknown',
      })
    })
}
