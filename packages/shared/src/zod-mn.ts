import { z } from "zod";

/**
 * Zod-ийн анхны (англи) алдааны мессежийг монгол болгоно.
 * Схем дотор тусгайлан бичсэн мессеж давуу эрхтэй.
 * Апп эхлэхэд нэг удаа дуудна: backend app.ts, frontend main.tsx.
 */
export function installMongolianZodErrors() {
  z.config({
    customError: (issue) => {
      switch (issue.code) {
        case "invalid_type":
          return issue.input === undefined ? "Заавал бөглөнө" : "Утгын төрөл буруу байна";
        case "too_small":
          if (issue.origin === "string") return `Хамгийн багадаа ${issue.minimum} тэмдэгт байна`;
          if (issue.origin === "array") return `Хамгийн багадаа ${issue.minimum} сонголт хийнэ үү`;
          return `${issue.minimum}-ээс бага байж болохгүй`;
        case "too_big":
          if (issue.origin === "string") return `Хамгийн ихдээ ${issue.maximum} тэмдэгт байна`;
          if (issue.origin === "array") return `Хамгийн ихдээ ${issue.maximum} сонголт хийнэ`;
          return `${issue.maximum}-аас их байж болохгүй`;
        case "invalid_value":
          return `Буруу утга. Боломжит утгууд: ${issue.values.map(String).join(", ")}`;
        case "invalid_format":
          return issue.format === "email" ? "Имэйл хаяг буруу байна" : "Формат буруу байна";
        case "unrecognized_keys":
          return `Танигдаагүй талбар: ${issue.keys.join(", ")}`;
        default:
          return "Утга буруу байна";
      }
    },
  });
}
