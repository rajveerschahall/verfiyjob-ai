const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

async function connectDatabase({ mongodbUri = "" } = {}) {
  let memoryServer = null;
  let uri = mongodbUri;

  if (!uri) {
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }

  await mongoose.connect(uri, {
    dbName: "virtual_job_fair",
  });

  async function disconnect() {
    await mongoose.disconnect();
    if (memoryServer) {
      await memoryServer.stop();
    }
  }

  return {
    uri,
    isEmbedded: Boolean(memoryServer),
    disconnect,
  };
}

module.exports = { connectDatabase };
