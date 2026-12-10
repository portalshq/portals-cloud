import type { NextConfig } from 'next'

/**
 * Next.js configuration optimized for fast development with Turbopack
 * - Uses Turbopack for dev (10-100x faster HMR) with --turbo flag
 * - Uses webpack for production builds (better compatibility with route re-exports)
 * - WebAssembly support for both bundlers
 * - Optimized package imports for icon libraries
 */
const nextConfig: NextConfig = {
  allowedDevOrigins: (process.env.NEXT_ALLOWED_DEV_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
  serverExternalPackages: ['@automerge/automerge', '@grpc/grpc-js', '@grpc/proto-loader'],
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
  },
  trailingSlash: true,
  // Keep /px exactly as requested; the Pages rewrite serves the trailing
  // slash internally without exposing a 308 to crawlers or visitors.
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      // Canonical IA: /assessment is canonical, /workflow/* are legacy.
      { source: '/workflow/assessment', destination: '/assessment', permanent: true },
      { source: '/workflow/assessment/:path*', destination: '/assessment', permanent: true },
      { source: '/resources/production-memory/brief', destination: '/production-memory#download', permanent: true },
      { source: '/resources/production-memory/brief/:path*', destination: '/production-memory#download', permanent: true },
      { source: '/resources/production-memory-brief/:path*', destination: '/production-memory#download', permanent: true },
      { source: '/production-memory-brief/:path*', destination: '/production-memory#download', permanent: true },
      { source: '/production-memory/brief', destination: '/production-memory#download', permanent: true },
      { source: '/production-memory/brief/:path*', destination: '/production-memory#download', permanent: true },
      { source: '/ai-production-workflow-risks', destination: '/use-cases', permanent: true },
      { source: '/workflow/ai-production-workflow-risks', destination: '/use-cases', permanent: true },
      // Canonical IA: /pilot is canonical, /paid-pilot/* are legacy.
      { source: '/paid-pilot', destination: '/pilot', permanent: true },
      { source: '/paid-pilot/:path*', destination: '/pilot/:path*', permanent: true },
    ]
  },
  async headers() {
    return [
      {
        source: '/embed/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' https://cdn.portals.works; connect-src 'self'; frame-ancestors 'self' https://x.com https://*.x.com https://twitter.com https://*.twitter.com; base-uri 'none'; form-action 'none'",
          },
          {key: 'X-Content-Type-Options', value: 'nosniff'},
          {key: 'Referrer-Policy', value: 'no-referrer'},
          {key: 'X-Robots-Tag', value: 'noindex, nofollow'},
          {key: 'Cache-Control', value: 'no-cache'},
        ],
      },
      {
        // The vendored px repository viewer: embeddable only by this site,
        // never indexed. 3D previews lazy-load pinned renderers from jsdelivr;
        // file bytes stay same-origin so connect-src is unchanged.
        source: '/viewer/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'none'; script-src 'self' https://cdn.jsdelivr.net; worker-src blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'",
          },
          {key: 'X-Content-Type-Options', value: 'nosniff'},
          {key: 'Referrer-Policy', value: 'no-referrer'},
          {key: 'X-Robots-Tag', value: 'noindex, nofollow'},
          {key: 'Cache-Control', value: 'no-cache'},
        ],
      },
    ]
  },
  async rewrites() {
    return [
      // Proxy PX landing page from GitHub Pages while keeping /px URL
      {
        source: '/px/:path*',
        destination: 'https://portalshq.github.io/px/:path*',
      },
    ]
  },
  env: {
    NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL || '/',
  },
  outputFileTracingIncludes: {
    '/*': [
      './public/fonts/pdf/*',
      './public/images/pdf/*',
      './node_modules/@automerge/automerge/dist/**/*.wasm',
      '../node_modules/@portalshq/capability-identity/dist/proto/*.proto',
    ],
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  webpack: (config) => {
    config.experiments = {
      ...(config.experiments || {}),
      asyncWebAssembly: true,
      syncWebAssembly: true,
    }

    return config
  },
}

export default nextConfig
