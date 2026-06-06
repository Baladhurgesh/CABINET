import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the cloudflared dev tunnel to reach dev resources / API routes.
  allowedDevOrigins: ["*.trycloudflare.com"],
};

export default nextConfig;
