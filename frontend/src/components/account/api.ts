export class AccountApiError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message)
    this.name = 'AccountApiError'
  }
}

/** Calls the same-origin account API; throws AccountApiError with a presentable message. */
export async function accountApi<T = void>(path: string, init: {method?: string; body?: unknown} = {}): Promise<T> {
  const response = await fetch(`/api/account/${path}`, {
    method: init.method ?? 'GET',
    headers: init.body === undefined ? undefined : {'Content-Type': 'application/json'},
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    credentials: 'same-origin',
  })
  if (response.status === 204) return undefined as T
  const data = (await response.json().catch(() => ({}))) as {error?: string; code?: string}
  if (!response.ok) throw new AccountApiError(data.error ?? 'Something went wrong. Please try again.', data.code)
  return data as T
}

/** Starts the Lore browser sign-in and navigates to it; resumes at `next` afterwards. */
export async function connectLoreIdentity(next: string): Promise<void> {
  const {loginUrl} = await accountApi<{loginUrl: string}>('identity/connect', {method: 'POST', body: {next}})
  window.location.assign(loginUrl)
}

export const buttonClass =
  'rounded border border-white/30 px-16 py-8 t-p-sm-sans text-white transition-colors hover:border-white disabled:opacity-50'
export const inputClass = 'w-full rounded border border-white/30 bg-transparent px-12 py-8 t-p-sm-sans text-white'
export const sectionClass = 'mx-auto min-h-screen max-w-3xl px-24 py-40'
