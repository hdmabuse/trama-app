const withNextIntl = require('next-intl/plugin')('./i18n.ts')
const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
})

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  staticPageGenerationTimeout: 180,
}

module.exports = withPWA(withNextIntl(nextConfig))
