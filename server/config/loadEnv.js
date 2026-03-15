const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

const serverRoot = path.resolve(__dirname, "..");
const envPath = path.join(serverRoot, ".env");
const fallbackEnvPath = path.join(serverRoot, ".env.example");

dotenv.config({
  path: fs.existsSync(envPath) ? envPath : fallbackEnvPath,
});
