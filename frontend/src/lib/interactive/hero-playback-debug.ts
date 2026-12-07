export function isAvalPlaybackDebugEnabled(
  nodeEnvironment: string | undefined = process.env.NODE_ENV,
  publicDebugFlag: string | undefined = process.env.NEXT_PUBLIC_AVAL_DEBUG,
): boolean {
  return nodeEnvironment === 'development' && publicDebugFlag === 'true'
}
