/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  // Fix for static assets
  trailingSlash: false,
  generateEtags: false,
  poweredByHeader: false,
  compress: true,
  // Disable image optimization for now
  images: {
    unoptimized: true,
  },
}

module.exports = nextConfig
