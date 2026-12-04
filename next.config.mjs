/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      { source: "/report-disaster", destination: "/report", permanent: false },
      { source: "/volunteer-login", destination: "/login", permanent: false },
      { source: "/volunteer-signup", destination: "/signup", permanent: false },
      { source: "/volunteer-signup-success", destination: "/login", permanent: false },
      { source: "/admin/login", destination: "/login?role=admin", permanent: false },
      { source: "/volunteer/dashboard", destination: "/volunteer", permanent: false },
      { source: "/admin/dashboard", destination: "/admin", permanent: false },
      { source: "/disaster/:id", destination: "/incidents/:id", permanent: false },
      { source: "/volunteer/disaster/:id", destination: "/volunteer/incidents/:id", permanent: false },
    ]
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" },
        ],
      },
    ]
  },
}

export default nextConfig
