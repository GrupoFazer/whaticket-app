import EmbeddedPostgres from "embedded-postgres";
import { writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const directory = dirname(fileURLToPath(import.meta.url));
const runtimeDirectory = resolve(directory, "../.local-runtime");

const postgres = new EmbeddedPostgres({
  databaseDir: resolve(runtimeDirectory, "postgres"),
  user: "whaticket",
  password: "whaticket_local_only",
  port: 5433,
  persistent: true,
  postgresFlags: ["-c", "listen_addresses=127.0.0.1"]
});

await postgres.initialise();
await postgres.start();
await postgres.createDatabase("whaticket");

const redis = spawn(resolve(directory, "../.runtime/redis-7.2.7/src/redis-server"), [
  "--bind", "127.0.0.1",
  "--port", "6380",
  "--save", "",
  "--appendonly", "no"
], { stdio: "inherit" });
await new Promise((resolveReady, rejectReady) => {
  const timeout = setTimeout(() => rejectReady(new Error("Redis did not start within 10 seconds")), 10000);
  redis.once("error", rejectReady);
  redis.stdout?.once("data", () => {
    clearTimeout(timeout);
    resolveReady();
  });
  setTimeout(() => {
    clearTimeout(timeout);
    resolveReady();
  }, 1000);
});

const env = [
  "NODE_ENV=development",
  "BACKEND_URL=http://127.0.0.1:8080",
  "FRONTEND_URL=http://127.0.0.1:3000",
  "PROXY_PORT=8080",
  "PORT=8080",
  "DB_HOST=127.0.0.1",
  "DB_DIALECT=postgres",
  "DB_PORT=5433",
  "DB_USER=whaticket",
  "DB_PASS=whaticket_local_only",
  "DB_NAME=whaticket",
  "JWT_SECRET=local-development-secret-change-before-production",
  "JWT_REFRESH_SECRET=local-development-refresh-secret-change-before-production",
  "REDIS_URI=redis://127.0.0.1:6380",
  "REDIS_OPT_LIMITER_MAX=1",
  "REGIS_OPT_LIMITER_DURATION=3000",
  "USER_LIMIT=50",
  "CONNECTIONS_LIMIT=10",
  "CLOSED_SEND_BY_ME=true",
  "OPENAI_API_KEY=local-ai-not-configured",
  "MERCADOPAGO_ACCESS_TOKEN=TEST-local-payments-disabled"
].join("\n") + "\n";

await writeFile(resolve(directory, "../backend/.env"), env, { mode: 0o600 });
console.log("Local services ready: PostgreSQL 127.0.0.1:5433; Redis 127.0.0.1:6380");

const stop = async () => {
  redis.kill("SIGTERM");
  await postgres.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
await new Promise(() => {});
