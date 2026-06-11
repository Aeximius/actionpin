import nextEnv from "@next/env"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const appDir = dirname(fileURLToPath(import.meta.url))
const { loadEnvConfig } = nextEnv

loadEnvConfig(resolve(appDir, "../.."))

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.shadcnspace.com",
      },
    ],
  },
  transpilePackages: ["@workspace/billing", "@workspace/db", "@workspace/ui"],
}

export default nextConfig
