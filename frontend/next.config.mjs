/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      {
        source: "/guided-demo",
        destination: "/",
        permanent: false,
      },
    ];
  },
  webpack(config, { isServer }) {
    if (isServer) config.externals.push("@stellar/stellar-sdk");
    // The official SPP browser SDK ships its worker entrypoints as standalone
    // ESM files. Next's client minifier treats those worker files as regular
    // scripts unless they are emitted as assets. The runtime supplies explicit
    // /spp-v5 worker URLs, so these package copies are only compatibility
    // assets required by the SDK facade's URL imports.
    config.module.rules.unshift({
      test: /stellar-private-payments[\\/]dist[\\/]workers[\\/].*\.js$/,
      type: "asset/resource",
      generator: { filename: "static/chunks/spp/[name].txt" },
    });
    return config;
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
    ];
  },
};

export default nextConfig;
