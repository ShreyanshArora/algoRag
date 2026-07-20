/** Proxy /api/* to FastAPI — the browser only ever talks to Next,
 *  so no CORS configuration is needed anywhere. */
const nextConfig = {
  async rewrites() {
    return [{ source: "/api/:path*", destination: "http://localhost:8000/:path*" }];
  },
};
export default nextConfig;
