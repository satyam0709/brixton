const apiInternalUrl = (
  process.env.API_INTERNAL_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

const backendOrigin = new URL(apiInternalUrl).origin;

const nextConfig = {
  trailingSlash: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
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
