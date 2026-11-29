import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  htmlLimitedBots: /.*/, // Keep Django-derived metadata in the initial HTML for every crawler.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};
export default config;
