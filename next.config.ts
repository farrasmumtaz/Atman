import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: 'security',
  },
  async redirects() {
    return [
      { source: '/products/senja', destination: '/products/fajar', statusCode: 301 },
      { source: '/products/hening', destination: '/products/teduh', statusCode: 301 },
    ];
  },
};

export default nextConfig;
