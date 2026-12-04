const express = require("express");
const cors = require("cors");
const path = require("node:path");

const { loadEnv } = require("./config/env");
const { connectDatabase } = require("./config/database");
const { seedDatabase } = require("./seed");
const { createAuthMiddleware } = require("./middleware/auth");
const { securityHeaders, requestLogger, createRateLimiter } = require("./middleware/security");
const { errorHandler } = require("./middleware/errorHandler");
const { createAuthRouter } = require("./routes/auth");
const { createPublicRouter } = require("./routes/public");
const { createStudentRouter } = require("./routes/student");
const { createCompanyRouter } = require("./routes/company");
const { createAdminRouter } = require("./routes/admin");

async function createApp(overrides = {}) {
  const config = loadEnv(overrides);
  const dbConn = await connectDatabase({ mongodbUri: config.mongodbUri });
  await seedDatabase();

  const auth = createAuthMiddleware({
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
  });
  const writeLimiter = createRateLimiter({ windowMs: 60_000, max: 150 });

  const app = express();
  app.disable("x-powered-by");
  app.use(securityHeaders);
  app.use(requestLogger);
  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(express.json({ limit: "2mb" }));

  app.use("/api/auth", createAuthRouter({ auth, rateLimiter: writeLimiter }));
  app.use("/api/student", createStudentRouter({ auth, maxFileSizeBytes: config.maxFileSizeBytes, rateLimiter: writeLimiter }));
  app.use("/api/company", createCompanyRouter({ auth, rateLimiter: writeLimiter }));
  app.use("/api/admin", createAdminRouter({ auth }));
  app.use("/api", createPublicRouter({ auth }));

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  app.use(express.static(config.publicDir));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(config.publicDir, "index.html"));
  });

  app.use(errorHandler);

  async function close() {
    await dbConn.disconnect();
  }

  return { app, config, dbConn, close };
}

module.exports = { createApp };
