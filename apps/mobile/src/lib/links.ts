import { router, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";

/**
 * Banner, мэдэгдэл дэх вэбийн холбоосыг (/products/x, /search?brand=y ...) аппын дэлгэц рүү хөрвүүлнэ.
 * Гадны хаяг бол апп доторх browser-оор нээнэ.
 */
export function toAppHref(url: string | null | undefined): Href | null {
  if (!url) return null;
  if (/^https?:\/\//.test(url)) return null;
  const [path = "/", qs = ""] = url.split("?");
  const params = Object.fromEntries(new URLSearchParams(qs));
  const seg = path.split("/").filter(Boolean);

  if (seg[0] === "products" && seg[1]) return { pathname: "/product/[slug]", params: { slug: seg[1] } };
  if (seg[0] === "category" && seg[1]) return { pathname: "/search", params: { ...params, category: seg[1] } };
  if (seg[0] === "search") return { pathname: "/search", params };
  if (seg[0] === "categories") return "/categories";
  if (seg[0] === "cart") return "/cart";
  if (seg[0] === "wishlist") return "/wishlist";
  if (seg[0] === "account" && seg[1] === "orders" && seg[2]) return { pathname: "/orders/[orderNumber]", params: { orderNumber: seg[2] } };
  if (seg[0] === "account" && seg[1] === "orders") return "/orders";
  if (seg.length === 0) return "/";
  return null;
}

export function openLink(url: string | null | undefined) {
  if (!url) return;
  const href = toAppHref(url);
  if (href) router.push(href);
  else if (/^https?:\/\//.test(url)) WebBrowser.openBrowserAsync(url).catch(() => undefined);
}
