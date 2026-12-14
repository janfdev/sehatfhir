import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@sehatfhir/fhir", "@sehatfhir/db", "@sehatfhir/scribe"],
};

export default nextConfig;
