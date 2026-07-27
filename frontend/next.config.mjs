/** Proxy /api/* to FastAPI — the browser only ever talks to Next,
 *  so no CORS configuration is needed anywhere.
 *  API_URL is the backend base URL: localhost in dev, the Azure
 *  Container App URL in prod. Set it in the frontend host's env. */
const API_URL = process.env.API_URL ?? "http://localhost:8000";

const nextConfig = {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/:path*` }];
  },
};
export default nextConfig;
