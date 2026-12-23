/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      {
        source: "/tools/print-lab",
        destination: "/tools/offset-lab",
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
