import { useEffect } from "react";
import { STORE_NAME } from "./utils";

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} — ${STORE_NAME}` : `${STORE_NAME} — Цахилгаан барааны дэлгүүр`;
  }, [title]);
}
