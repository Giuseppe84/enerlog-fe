import type { NextConfig } from "next";

const backendOrigin =
  process.env.BACKEND_INTERNAL_ORIGIN ?? "http://energol_backend_api:4000";

const avatarHost = process.env.AVATAR_HOST ?? "10.0.1.79";
const avatarPort = process.env.AVATAR_PORT ?? "9002";
const avatarProtocol = (process.env.AVATAR_PROTOCOL ?? "http") as
  | "http"
  | "https";

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendOrigin}/api/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  images: {
    unoptimized: process.env.NEXT_IMAGES_UNOPTIMIZED === "true",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
        pathname: "/**",
      },
      {
        protocol: avatarProtocol,
        hostname: avatarHost,
        port: avatarPort,
        pathname: "/avatars/**",
      },
    ],
  },
};

export default nextConfig;