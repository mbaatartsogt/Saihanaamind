import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { prisma } from "./lib/prisma.js";
import { startExpiryJob } from "./jobs/expirePendingOrders.js";
import { qpay } from "./modules/payments/qpay.client.js";

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(`🚀 API ажиллаж байна: http://localhost:${env.PORT}/api/v1 (${env.NODE_ENV})`);
  logger.info(`💳 QPay горим: ${qpay.mode}${qpay.mode === "mock" ? " (туршилтын — жинхэнэ төлбөр авахгүй)" : ""}`);
});

const stopExpiryJob = startExpiryJob();

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`${signal} хүлээн авлаа, серверийг зогсоож байна...`);
  stopExpiryJob();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  // 10 секундын дотор хаагдаагүй бол хүчээр зогсооно
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "unhandledRejection");
});
