import { logger } from "../lib/logger.js";
import { expireStaleOrders } from "../modules/orders/orders.service.js";

const INTERVAL_MS = 60_000;

/**
 * Минут тутам төлбөрийн хугацаа дууссан захиалгуудыг цуцалж, нөөцийг буцаана.
 * Олон instance ажиллуулбал conditional UPDATE-ийн ачаар давхар цуцлахгүй.
 */
export function startExpiryJob() {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const n = await expireStaleOrders();
      if (n > 0) logger.info(`⏱  ${n} хугацаа дууссан захиалгыг шалгалаа`);
    } catch (err) {
      logger.error({ err }, "Expiry job алдаа");
    } finally {
      running = false;
    }
  };
  const timer = setInterval(tick, INTERVAL_MS);
  timer.unref();
  void tick();
  return () => clearInterval(timer);
}
