'use client'

export function ErrorNote({message}: {message?: string}) {
  return message ? (
    <p role="alert" className="mt-12 t-p-sm-sans">
      {message}
    </p>
  ) : null
}
