/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow images from Supabase storage if needed
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
    ],
  },
}

module.exports = nextConfig
