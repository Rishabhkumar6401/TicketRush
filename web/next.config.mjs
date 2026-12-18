// The browser only talks to this app. Calls to /api/* and /auth/* are passed on to the API,
// so the login cookie is "ours" (same site) and we need no CORS setup.
const API_URL = process.env.API_URL || "http://localhost:4000";

const nextConfig = {
  output: "standalone", // a small self-contained server for the Docker image
  poweredByHeader: false,
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${API_URL}/:path*` },
      { source: "/auth/:path*", destination: `${API_URL}/auth/:path*` },
    ];
  },
};

export default nextConfig;
