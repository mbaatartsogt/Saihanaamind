import { useQuery } from "@tanstack/react-query";
import { DEFAULT_FOOTER, type SiteSettingsResponse } from "@volt/shared";
import { api } from "@/lib/api";

export const siteKey = ["site"] as const;

/** Сайтын нийтийн тохиргоо (footer). Ачаалах хооронд анхдагч утга. */
export function useSiteSettings() {
  return useQuery({
    queryKey: siteKey,
    queryFn: async () => (await api.get<SiteSettingsResponse>("/site")).data,
    staleTime: 5 * 60_000,
    placeholderData: { footer: DEFAULT_FOOTER },
  });
}
