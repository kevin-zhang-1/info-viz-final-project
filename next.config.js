/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["localhost", "127.0.0.1"],
  experimental: {
    devtoolSegmentExplorer: false
  }
};

module.exports = nextConfig;
