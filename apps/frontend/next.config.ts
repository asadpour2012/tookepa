import fs from 'node:fs';
import path from 'node:path';

import type { NextConfig } from 'next';

type BundleStats = {
  toJson: (options: Record<string, boolean | number>) => unknown;
};

type BundleCompiler = {
  hooks: {
    done: {
      tap: (
        name: string,
        callback: (stats: BundleStats) => void,
      ) => void;
    };
  };
};

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Keep metadata inside <head> for Lighthouse and HTML-limited crawlers.
  // Preserve Next.js default HTML-limited bot coverage.
  htmlLimitedBots:
    /Android|Chrome\/\d+|Chrome-Lighthouse|[\w-]+-Google|Google-[\w-]+|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight/i,

  images: {
    formats: ['image/avif', 'image/webp'],
  },
  webpack(config, { isServer }) {
    if (!isServer && process.env.ANALYZE_BUNDLE === '1') {
      config.plugins.push({
        apply(compiler: BundleCompiler) {
          compiler.hooks.done.tap('TookepaClientBundleStatsPlugin', (stats) => {
            const outputPath = path.join(
              process.cwd(),
              '.next',
              'tookepa-client-bundle-stats.json',
            );

            fs.mkdirSync(path.dirname(outputPath), { recursive: true });

            fs.writeFileSync(
              outputPath,
              JSON.stringify(
                stats.toJson({
                  all: false,
                  assets: true,
                  entrypoints: true,
                  chunks: true,
                  chunkModules: true,
                  cachedModules: true,
                  modules: true,
                  reasons: true,
                  modulesSpace: 100000,
                  chunkModulesSpace: 100000,
                  nestedModules: true,
                  orphanModules: true,
                  runtimeModules: true,
                }),
                null,
                2,
              ),
              'utf8',
            );
          });
        },
      });
    }

    return config;
  },
  // PWA-ready: manifest در src/app/manifest.ts تعریف شده
  // HTTPS برای نصب PWA لازم است (یا localhost)
};

export default nextConfig;