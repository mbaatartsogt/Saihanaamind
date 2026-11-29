#!/usr/bin/env node
/**
 * Production эхлүүлэгч (Render г.м. сервер дээр `npm start`):
 *   1. Migration-уудыг ажиллуулна (prisma migrate deploy)
 *   2. SEED_IF_EMPTY=true бөгөөд мэдээллийн сан хоосон бол жишээ өгөгдөл суулгана
 *   3. Backend-ийг асаана (вэб сайт ба аппын вэб хувилбарыг хамт үйлчилнэ)
 */
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BACKEND = join(ROOT, "apps", "backend");

function run(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: BACKEND, stdio: "inherit", shell: process.platform === "win32", env: process.env });
  if (r.status !== 0) {
    console.error(`✖ ${cmd} ${args.join(" ")} амжилтгүй (код ${r.status})`);
    process.exit(r.status ?? 1);
  }
}

async function isEmpty() {
  const { Client } = createRequire(join(BACKEND, "package.json"))("pg");
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query('SELECT COUNT(*)::int AS n FROM "User"');
    return rows[0].n === 0;
  } finally {
    await client.end();
  }
}

if (!process.env.DATABASE_URL) {
  console.error("✖ DATABASE_URL тохируулаагүй байна");
  process.exit(1);
}

console.log("▶ Migration…");
run("npx", ["prisma", "migrate", "deploy"]);

const seedIfEmpty = ["true", "1"].includes((process.env.SEED_IF_EMPTY ?? "").toLowerCase());
if (seedIfEmpty && (await isEmpty())) {
  console.log("▶ Мэдээллийн сан хоосон — жишээ өгөгдөл суулгаж байна…");
  run("npx", ["prisma", "db", "seed"]);
}

console.log("▶ Сервер асаж байна…");
const server = spawn(process.execPath, [join(BACKEND, "dist", "server.js")], { cwd: BACKEND, stdio: "inherit", env: process.env });
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => server.kill(sig));
server.on("exit", (code) => process.exit(code ?? 0));
