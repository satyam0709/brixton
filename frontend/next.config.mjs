const apiInternalUrl = (
  process.env.API_INTERNAL_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

const backendOrigin = new URL(apiInternalUrl).origin;

const isProduction = process.env.NODE_ENV === "production";

const baseSecurityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  ...(isProduction
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig = {
  poweredByHeader: false,
  trailingSlash: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          ...baseSecurityHeaders,
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          ...baseSecurityHeaders,
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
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
  async redirects() {
    return [
      {
        source: "/about",
        destination: "/aboutus/",
        permanent: true,
      },
      {
        source: "/about/",
        destination: "/aboutus/",
        permanent: true,
      },
      {
        source: "/blog",
        destination: "/blogs/",
        permanent: true,
      },
      {
        source: "/blog/",
        destination: "/blogs/",
        permanent: true,
      },
      {
        source: "/product-category/engineering-parts",
        destination: "/product-category/enginerring-parts/",
        permanent: true,
      },
      {
        source: "/product-category/engineering-parts/",
        destination: "/product-category/enginerring-parts/",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/media/uploads/:fileName/",
        destination: `${backendOrigin}/media/uploads/:fileName`,
      },
      {
        source: "/media/uploads/:fileName",
        destination: `${backendOrigin}/media/uploads/:fileName`,
      },
      {
        source: "/api/v1/enquiries/",
        destination: `${apiInternalUrl}/enquiries`,
      },
      {
        source: "/api/v1/enquiries",
        destination: `${apiInternalUrl}/enquiries`,
      },
      {
        source: "/api/v1/admin/session/",
        destination: `${apiInternalUrl}/admin/session`,
      },
      {
        source: "/api/v1/admin/session",
        destination: `${apiInternalUrl}/admin/session`,
      },
      {
        source: "/api/v1/admin/:path*/",
        destination: `${apiInternalUrl}/admin/:path*`,
      },
      {
        source: "/api/v1/admin/:path*",
        destination: `${apiInternalUrl}/admin/:path*`,
      },
    ];
  },
};

export default nextConfig;
