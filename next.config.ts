import type { NextConfig } from "next";

const PRODUCTION_VERCEL_HOST_REGEX =
  "^(?:kaggadu\\.vercel\\.app|kaggadu-mrangaswamy061s-projects\\.vercel\\.app|kaggadu-git-(?:main|master)-mrangaswamy061s-projects\\.vercel\\.app)$";

const TYPO_ROUTE_REDIRECTS: Array<[string, string]> = [
  ["/trek", "/treks"],
  ["/trecks", "/treks"],
  ["/trekking", "/treks"],
  ["/trecking", "/treks"],
  ["/trip", "/trips"],
  ["/camp", "/camping"],
  ["/campings", "/camping"],
  ["/kid", "/kids"],
  ["/event", "/events"],
  ["/evnts", "/events"],
  ["/volunteer", "/volunteers"],
  ["/volunteering", "/volunteers"],
  ["/trek-leader", "/trek-leaders"],
  ["/trekleader", "/trek-leaders"],
  ["/trekleaders", "/trek-leaders"],
  ["/leaders", "/trek-leaders"],
  ["/guides", "/trek-leaders"],
  ["/collaboration", "/collaborations"],
  ["/contactus", "/contact"],
  ["/contact-us", "/contact"],
  ["/privacy", "/privacy-policy"],
  ["/terms", "/terms-and-conditions"],
  ["/book", "/events"],
  ["/booking", "/events"],
  ["/bookings", "/events"],
  ["/home", "/"],
  ["/about", "/"],
  ["/about-us", "/"],
];

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "host", value: PRODUCTION_VERCEL_HOST_REGEX }],
        destination: "https://www.kaggadu.com/",
        permanent: true,
      },
      {
        source: "/:path((?!api(?:/|$)|_next/).+)",
        has: [{ type: "host", value: PRODUCTION_VERCEL_HOST_REGEX }],
        destination: "https://www.kaggadu.com/:path",
        permanent: true,
      },
      ...TYPO_ROUTE_REDIRECTS.map(([source, destination]) => ({
        source,
        destination,
        permanent: true,
      })),
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: ".*\\.vercel\\.app" }],
        missing: [{ type: "host", value: PRODUCTION_VERCEL_HOST_REGEX }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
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
