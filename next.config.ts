import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { nextOutputDirectory } from "./lib/config/build";
import { getPublicOnlineConfig, onlineTesting } from "./lib/config/environment";

// Validate browser settings before Next can inline them into compiled bundles.
if (onlineTesting()) getPublicOnlineConfig();

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  distDir: nextOutputDirectory(),
  allowedDevOrigins: ["127.0.0.1"],
  // Bundle the Admin SDK authentication chain: some serverless runtimes disable require(ESM).
  transpilePackages: ["firebase-admin", "jwks-rsa", "jose"],
  // Firestore's REST serializer recognises int64 values by the Long constructor name.
  serverExternalPackages: ["long"],
  outputFileTracingExcludes: {
    "/*": ["./.env", "./.env.*", "./.firebase/**/*", "./.secrets/**/*", "./docs/project/evidence/**/*", "./*service-account*.json", "./firebase-adminsdk-*.json"],
  },
};

export default withNextIntl(nextConfig);
