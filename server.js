const { createApp } = require("./src/app");

async function start() {
  const { app, config, dbConn, close } = await createApp();

  const server = app.listen(config.port, () => {
    console.log(`Virtual Job Fair Platform listening on http://localhost:${config.port}`);
    console.log(`MongoDB connected (${dbConn.isEmbedded ? "embedded MongoMemoryServer" : "external MONGODB_URI"})`);
  });

  function shutdown(signal) {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 6000).unref();
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
