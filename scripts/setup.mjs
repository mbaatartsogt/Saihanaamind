#!/usr/bin/env node
/**
 * SaihanaaMind — нэг командаар local орчин бэлдэнэ:
 *   1. npm хамаарлууд (байхгүй бол суулгана)
 *   2. apps/backend/.env, apps/frontend/.env үүсгэнэ (PostgreSQL-ийн мэдээллийг асууна, JWT secret үүсгэнэ)
 *   3. PostgreSQL-д холбогдож, database байхгүй бол үүсгэнэ
 *   4. Migration + seed
 *
 * Ажиллуулах:  npm run setup
 * Асуултгүй (CI):  SETUP_DB_PASSWORD=... npm run setup -- --yes
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BACKEND = join(ROOT, "apps", "backend");
const FRONTEND = join(ROOT, "apps", "frontend");
const BACKEND_ENV = join(BACKEND, ".env");
const FRONTEND_ENV = join(FRONTEND, ".env");
const YES = process.argv.includes("--yes") || process.argv.includes("-y");

const c = {
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  red: (s) => `\x1b[31m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
};
const step = (n, text) => console.log(`\n${c.bold(`[${n}/5]`)} ${text}`);
const ok = (text) => console.log(`  ${c.green("✔")} ${text}`);
const warn = (text) => console.log(`  ${c.yellow("!")} ${text}`);
const fail = (text) => {
  console.error(`\n  ${c.red("✖")} ${text}\n`);
  process.exit(1);
};

const rl = createInterface({ input: process.stdin, output: process.stdout });
async function ask(question, def = "") {
  if (YES) return def;
  const answer = (await rl.question(`  ${question}${def ? c.dim(` [${def}]`) : ""}: `)).trim();
  return answer || def;
}
async function confirm(question, def = true) {
  if (YES) return def;
  const a = (await ask(`${question} ${def ? "(Y/n)" : "(y/N)"}`)).toLowerCase();
  return a ? a.startsWith("y") || a.startsWith("т") : def;
}

function run(cmd, args, cwd = ROOT) {
  const res = spawnSync(cmd, args, { cwd, stdio: "inherit", shell: true, env: process.env });
  return res.status === 0;
}

/** .env файлаас нэг утгыг уншина */
function readEnvValue(file, key) {
  if (!existsSync(file)) return undefined;
  const line = readFileSync(file, "utf8")
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${key}=`));
  return line?.slice(key.length + 1).replace(/^["']|["']$/g, "");
}

async function main() {
  console.log(c.bold("\n⚡ SaihanaaMind — тохиргоо\n"));

  // ── 1. Node + хамаарлууд ──
  step(1, "Node.js болон хамаарлууд");
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 20 || (major === 20 && minor < 19)) {
    fail(`Node.js 20.19 эсвэл түүнээс дээш хувилбар хэрэгтэй (одоо ${process.versions.node}). https://nodejs.org-оос LTS хувилбарыг суулгана уу.`);
  }
  ok(`Node.js ${process.versions.node}`);

  const backendRequire = createRequire(join(BACKEND, "package.json"));
  let pg;
  try {
    pg = backendRequire("pg");
    ok("Хамаарлууд суусан байна");
  } catch {
    warn("Хамаарлууд суугаагүй байна — npm install ажиллуулж байна (хэдэн минут болно)...");
    if (!run("npm", ["install"])) fail("npm install амжилтгүй боллоо. Дээрх алдааг шалгана уу.");
    pg = backendRequire("pg");
    ok("Хамаарлууд суулаа");
  }

  // ── 2. .env файлууд ──
  step(2, "Орчны тохиргоо (.env)");
  let databaseUrl = readEnvValue(BACKEND_ENV, "DATABASE_URL");
  let createEnv = !databaseUrl;
  if (databaseUrl) {
    ok("apps/backend/.env аль хэдийн байна");
    createEnv = !(await confirm("Одоо байгаа тохиргоог ашиглах уу?", true));
  }

  let db;
  if (createEnv) {
    console.log(c.dim("  PostgreSQL-ийн холболтын мэдээллийг оруулна уу (Enter дарвал [хаалтанд] байгааг авна)."));
    db = {
      host: await ask("Host", process.env.SETUP_DB_HOST ?? "localhost"),
      port: Number(await ask("Port", process.env.SETUP_DB_PORT ?? "5432")),
      user: await ask("Хэрэглэгч", process.env.SETUP_DB_USER ?? "postgres"),
      password: await ask("Нууц үг (PostgreSQL суулгахдаа өгсөн)", process.env.SETUP_DB_PASSWORD ?? ""),
      database: await ask("Database нэр", process.env.SETUP_DB_NAME ?? "volt_store"),
    };
  } else {
    const u = new URL(databaseUrl);
    db = {
      host: u.hostname,
      port: Number(u.port || 5432),
      user: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      database: u.pathname.replace(/^\//, ""),
    };
  }

  // ── 3. PostgreSQL холболт + database ──
  step(3, `PostgreSQL (${db.host}:${db.port})`);
  for (let attempt = 1; ; attempt++) {
    const client = new pg.Client({ ...db, database: "postgres", connectionTimeoutMillis: 5000 });
    try {
      await client.connect();
      const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [db.database]);
      if (rowCount === 0) {
        await client.query(`CREATE DATABASE "${db.database.replace(/"/g, '""')}"`);
        ok(`"${db.database}" database үүсгэлээ`);
      } else {
        ok(`"${db.database}" database байна`);
      }
      await client.end();
      break;
    } catch (err) {
      await client.end().catch(() => {});
      if (err.code === "ECONNREFUSED" || err.code === "ENOTFOUND" || /timeout/i.test(err.message)) {
        fail(
          `PostgreSQL-д холбогдож чадсангүй (${db.host}:${db.port}).\n` +
            "     • PostgreSQL суусан эсэхийг шалгана уу: https://www.postgresql.org/download/\n" +
            "     • Windows: Services → postgresql-x64-XX → Start\n" +
            "     • Docker байгаа бол: npm run db:up",
        );
      }
      if (err.code === "28P01" && createEnv && !YES && attempt < 3) {
        warn("Нууц үг буруу байна. Дахин оруулна уу.");
        db.password = await ask("Нууц үг", "");
        continue;
      }
      if (err.code === "28P01") fail(`"${db.user}" хэрэглэгчийн нууц үг буруу байна.`);
      if (err.code === "42501") fail(`"${db.user}" хэрэглэгч database үүсгэх эрхгүй байна. postgres хэрэглэгч ашиглана уу.`);
      fail(`PostgreSQL алдаа: ${err.message}`);
    }
  }

  if (createEnv) {
    const auth = `${encodeURIComponent(db.user)}${db.password ? `:${encodeURIComponent(db.password)}` : ""}`;
    databaseUrl = `postgresql://${auth}@${db.host}:${db.port}/${encodeURIComponent(db.database)}?schema=public`;
    const secret = randomBytes(48).toString("hex");
    const content = readFileSync(join(BACKEND, ".env.example"), "utf8")
      .replace(/^DATABASE_URL=.*$/m, `DATABASE_URL=${databaseUrl}`)
      .replace(/^JWT_ACCESS_SECRET=.*$/m, `JWT_ACCESS_SECRET=${secret}`);
    writeFileSync(BACKEND_ENV, content, "utf8");
    ok("apps/backend/.env үүсгэлээ (JWT secret автоматаар үүссэн)");
  }
  if (!existsSync(FRONTEND_ENV)) {
    copyFileSync(join(FRONTEND, ".env.example"), FRONTEND_ENV);
    ok("apps/frontend/.env үүсгэлээ");
  } else {
    ok("apps/frontend/.env байна");
    // Хуучин нэрийг шинэ нэрээр солино
    const fe = readFileSync(FRONTEND_ENV, "utf8");
    if (/^VITE_STORE_NAME=Volt\s*$/m.test(fe)) {
      writeFileSync(FRONTEND_ENV, fe.replace(/^VITE_STORE_NAME=Volt\s*$/m, "VITE_STORE_NAME=SaihanaaMind"), "utf8");
      ok("Дэлгүүрийн нэрийг SaihanaaMind болгож шинэчиллээ");
    }
  }

  // ── 4. Migration ──
  step(4, "Database хүснэгтүүд (migration)");
  if (!run("npm", ["run", "build:shared"])) fail("@volt/shared build амжилтгүй.");
  // Шинэ хувилбар задалсан үед хуучин Prisma client үлдэхээс сэргийлж үргэлж дахин үүсгэнэ
  if (!run("npm", ["run", "db:generate", "-w", "@volt/backend"])) fail("Prisma client үүсгэж чадсангүй. Дээрх алдааг шалгана уу.");
  if (!run("npm", ["run", "db:deploy"])) fail("Migration амжилтгүй. Дээрх алдааг шалгана уу.");
  ok("Migration дууслаа");

  // ── 5. Seed ──
  step(5, "Анхны өгөгдөл (seed)");
  if (!run("npm", ["run", "db:seed"])) fail("Seed амжилтгүй. Дээрх алдааг шалгана уу.");

  console.log(`
${c.green(c.bold("✔ Бэлэн боллоо!"))}

  Ажиллуулах:   ${c.bold("npm run dev")}
  Нээх:         ${c.bold("http://localhost:5173")}

  Админ:        ${c.bold("http://localhost:5173/admin/login")}  admin@volt.mn / ${readEnvValue(BACKEND_ENV, "SEED_ADMIN_PASSWORD") ?? "Admin12345"}
  Хэрэглэгч:    bat@example.mn / Customer123
`);
}

main()
  .catch((err) => fail(err?.message ?? String(err)))
  .finally(() => rl.close());
