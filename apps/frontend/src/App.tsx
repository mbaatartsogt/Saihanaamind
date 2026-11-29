import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import { useEffect } from "react";
import { RouterProvider } from "react-router-dom";
import { Toaster, toast } from "sonner";
import { meKey } from "@/features/auth/hooks";
import { setSessionExpiredHandler } from "@/lib/api";
import { router } from "@/router";
import { applyTheme, useThemeStore } from "@/stores/theme";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      retry: (count, err) => {
        // 4xx алдааг дахин оролдохгүй
        if (axios.isAxiosError(err) && err.response && err.response.status < 500) return false;
        return count < 2;
      },
    },
  },
});

export default function App() {
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => applyTheme(theme), [theme]);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      const wasLoggedIn = !!queryClient.getQueryData(meKey);
      queryClient.setQueryData(meKey, null);
      if (wasLoggedIn) toast.info("Нэвтрэлтийн хугацаа дууссан. Дахин нэвтэрнэ үү.");
    });
  }, []);

  const resolvedDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster
        position="top-center"
        theme={resolvedDark ? "dark" : "light"}
        richColors
        closeButton
        toastOptions={{ className: "!rounded-lg !font-sans" }}
        offset={{ top: 76 }}
        mobileOffset={{ top: 72 }}
      />
    </QueryClientProvider>
  );
}
