import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: 'security',
  },
  async redirects() {
    return [
      { source: '/products/senja', destination: '/#aroma-pertama', statusCode: 301 },
      { source: '/products/hening', destination: '/#aroma-pertama', statusCode: 301 },
      { source: '/products/fajar', destination: '/#aroma-pertama', statusCode: 307 },
      { source: '/products/teduh', destination: '/#aroma-pertama', statusCode: 307 },
    ];
  },
};

export default nextConfig;
