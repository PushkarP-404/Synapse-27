import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // AGENTS.md is written by hand: don't let `next dev` add to it
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: {
    // stops Next picking up lockfiles in parent folders
    root: __dirname,
  },
};

export default nextConfig;
