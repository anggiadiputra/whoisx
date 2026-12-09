import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Gives `next dev` the bindings from wrangler.jsonc (a local D1 database in .wrangler/)
initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  // Keep Prisma out of the server bundle so OpenNext can ship its workerd build
  serverExternalPackages: ['@prisma/client', '.prisma/client'],


  // Webpack configuration for better performance
  webpack: (config, { dev, isServer }) => {
    if (dev && !isServer) {
      // Prevent chunk loading errors in development
      config.output.hotUpdateChunkFilename = 'static/webpack/[id].[fullhash].hot-update.js'
      config.output.hotUpdateMainFilename = 'static/webpack/[fullhash].hot-update.json'
      
      // Faster rebuilds in development
      config.watchOptions = {
        poll: 1000,
        aggregateTimeout: 300,
      }
    }
    
    return config
  },
  
  // Experimental features for better performance
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      '@radix-ui/react-dialog',
      '@radix-ui/react-select',
      '@radix-ui/react-label',
      '@radix-ui/react-switch',
      'date-fns'
    ],
  },
  
  // The "N" dev badge sat on top of the phone tab bar; build errors still open the overlay
  devIndicators: false,
  
  // Image optimization
  images: {
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 60,
  },
  
  // Compiler optimizations
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
}

export default nextConfig;
