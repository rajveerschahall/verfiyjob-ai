const fs = require("node:fs");
const path = require("node:path");

function loadEnv(overrides = {}) {
  const rootDir = path.resolve(__dirname, "..", "..");
  const envPath = path.join(rootDir, ".env");

  if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
    try {
      process.loadEnvFile(envPath);
    } catch {
      // Ignore malformed .env and use safe defaults.
    }
  }

  return {
    port: Number(overrides.port ?? process.env.PORT ?? 3000),
    nodeEnv: overrides.nodeEnv ?? process.env.NODE_ENV ?? "development",
    mongodbUri: overrides.mongodbUri ?? (process.env.MONGODB_URI || "").trim(),
    jwtSecret:
      overrides.jwtSecret ??
      process.env.JWT_SECRET ??
      "dev-only-virtual-job-fair-secret-change-in-prod",
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
    maxFileSizeBytes: 5 * 1024 * 1024,
    corsOrigin: process.env.CORS_ORIGIN || true,
    publicDir: path.join(rootDir, "public"),
  };
}

module.exports = { loadEnv };
