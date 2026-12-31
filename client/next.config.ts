import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // refreshed in the background after 5 min; a quiet day still gets the old copy at once instead of waiting for the API
    listings: { stale: 300, revalidate: 300, expire: 86400 },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" }, // city tiles, auth page art
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }, // listing photos
    ],
  },
  experimental: {
    serverActions: { bodySizeLimit: "6mb" }, // one listing photo (max 5 MB) per uploadPhoto call
  },
  // Browser calls /api/* on this origin and Next forwards them to the Express server: same origin, so no CORS.
  async redirects() {
    // old links and bookmarks
    return [
      { source: "/shortlist", destination: "/favorites", permanent: true },
      { source: "/broker/listings", destination: "/broker#listings", permanent: false }, // listings live on the overview now
    ]
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${process.env.API_ORIGIN ?? "http://localhost:4000"}/api/:path*` }]
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
