import {
  formatDateTime,
  formatMNT,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  PAYMENT_METHOD_INFO,
  type AdminDashboard,
  type OrderStatus,
} from "@volt/shared";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  MessageSquareText,
  PackageOpen,
  ReceiptText,
  ShoppingBag,
  Clock3,
  TrendingDown,
  TrendingUp,
  Truck,
  UserPlus,
} from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Delta, Panel, table } from "@/components/admin/ui";
import { OrderStatusBadge } from "@/components/checkout/OrderStatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminDashboard } from "@/features/admin/api";
import { useAdminMe } from "@/features/admin/auth";
import { usePageTitle } from "@/lib/usePageTitle";
import { assetUrl, cn } from "@/lib/utils";
import { StockAdjust } from "./StockAdjust";

const RANGES = [7, 30, 90] as const;

/** Захиалгын төлөв бүрийн өнгө (график, тайлбар) */
const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: "#f0a34a",
  PAID: "#6382ff",
  PROCESSING: "#2b50ec",
  SHIPPED: "#8b5cf6",
  DELIVERED: "#12805c",
  CANCELLED: "#a3a8b5",
};

/** ₮1.2сая, ₮350мян — тэнхлэгт богино хэлбэр */
function shortMNT(v: number) {
  if (v >= 1_000_000)
    return `${(v / 1_000_000).toFixed(v >= 10_000_000 ? 0 : 1)}сая`;
  if (v >= 1_000) return `${Math.round(v / 1_000)}мян`;
  return String(v);
}

const dayLabel = (iso: string) => {
  const [, m, d] = iso.split("-");
  return `${Number(m)}/${Number(d)}`;
};

const MONTHS = [
  "1-р сар",
  "2-р сар",
  "3-р сар",
  "4-р сар",
  "5-р сар",
  "6-р сар",
  "7-р сар",
  "8-р сар",
  "9-р сар",
  "10-р сар",
  "11-р сар",
  "12-р сар",
];
const WEEKDAYS = [
  "Ням",
  "Даваа",
  "Мягмар",
  "Лхагва",
  "Пүрэв",
  "Баасан",
  "Бямба",
];

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Оройн мэнд";
  if (h < 12) return "Өглөөний мэнд";
  if (h < 18) return "Өдрийн мэнд";
  return "Оройн мэнд";
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

const AVATAR_COLORS = [
  "#2b50ec",
  "#8b5cf6",
  "#12805c",
  "#e07a10",
  "#d6336c",
  "#0e7490",
];
function avatarColor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

/** Бараан дэвсгэр дээрх өсөлт/бууралт */
function DarkDelta({
  current,
  previous,
}: {
  current: number;
  previous: number;
}) {
  if (previous === 0) {
    return current > 0 ? (
      <span className="rounded-full bg-white/10 px-2.5 py-1 text-[12.5px] font-semibold text-white/80">
        Шинэ
      </span>
    ) : null;
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  const up = pct >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] font-semibold tabular-nums",
        up
          ? "bg-[#12805c]/25 text-[#5ee0a8]"
          : "bg-[#d92d20]/25 text-[#ff8a80]",
      )}
      title="Өмнөх ижил хугацаатай харьцуулсан"
    >
      {up ? (
        <TrendingUp className="size-3.5" aria-hidden />
      ) : (
        <TrendingDown className="size-3.5" aria-hidden />
      )}
      {up ? "+" : "−"}
      {Math.abs(pct)}%
    </span>
  );
}

const tooltipStyle = {
  background: "var(--canvas)",
  border: "1px solid var(--line)",
  borderRadius: 12,
  fontSize: 13,
  color: "var(--ink)",
  boxShadow: "0 8px 24px rgba(16,24,40,.08)",
};

/** Жижиг чиг хандлагын график (KPI картанд) */
function Sparkline({ data, color }: { data: number[]; color: string }) {
  const id = useId().replace(/:/g, "");
  const points = data.map((v, i) => ({ i, v }));
  return (
    <div className="h-10 w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={points}
          margin={{ top: 2, right: 0, bottom: 0, left: 0 }}
        >
          <defs>
            <linearGradient id={`sp-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.28} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={1.8}
            fill={`url(#sp-${id})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function Kpi({
  label,
  value,
  icon,
  color,
  delta,
  spark,
  footer,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  color: string;
  delta?: ReactNode;
  spark?: number[];
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-line bg-canvas p-4 sm:p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2.5 text-[13px] font-medium text-muted">
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-lg"
            style={{ background: `${color}1f`, color }}
            aria-hidden
          >
            {icon}
          </span>
          <span className="line-clamp-2 leading-tight">{label}</span>
        </span>
      </div>
      <div className="mt-4 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <p className="truncate text-[21px] font-semibold leading-none tracking-[-0.035em] tabular-nums sm:text-[28px]">{value}</p>
        {delta}
      </div>
      {spark && spark.some((v) => v > 0) ? (
        <div className="mt-3">
          <Sparkline data={spark} color={color} />
        </div>
      ) : footer ? (
        <div className="mt-3 flex h-10 items-end">{footer}</div>
      ) : (
        <div className="mt-3 h-10" />
      )}
    </div>
  );
}

/** Хийх ёстой ажлууд — зөвхөн тоо нь > 0 */
function Tasks({ data }: { data: AdminDashboard }) {
  const items = [
    data.attentionOrders > 0 && {
      to: "/admin/orders?attention=true",
      icon: AlertTriangle,
      count: data.attentionOrders,
      text: "төлбөр буцаан олгох",
      tone: "alert",
    },
    data.toShip > 0 && {
      to: "/admin/orders?status=PAID",
      icon: Truck,
      count: data.toShip,
      text: "захиалга илгээх",
      tone: "info",
    },
    data.lowStockTotal > 0 && {
      to: "/admin/products?status=low",
      icon: PackageOpen,
      count: data.lowStockTotal,
      text: "хувилбарын нөөц бага",
      tone: "warn",
    },
    data.pendingReviews > 0 && {
      to: "/admin/reviews?status=PENDING",
      icon: MessageSquareText,
      count: data.pendingReviews,
      text: "сэтгэгдэл батлах",
      tone: "info",
    },
  ].filter(Boolean) as {
    to: string;
    icon: typeof Truck;
    count: number;
    text: string;
    tone: "alert" | "warn" | "info";
  }[];

  if (!items.length) {
    return (
      <p className="mb-6 rounded-2xl border border-dashed border-line px-5 py-4 text-sm text-muted">
        Хийх шаардлагатай ажил алга — бүх захиалга, нөөц, сэтгэгдэл хэвийн
        байна.
      </p>
    );
  }
  return (
    <ul
      className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Хийх ажлууд"
    >
      {items.map((it) => (
        <li key={it.to}>
          <Link
            to={it.to}
            className={cn(
              "group flex items-center gap-3 rounded-2xl border bg-canvas p-4 transition-colors",
              it.tone === "alert"
                ? "border-sale/30 hover:border-sale/60"
                : it.tone === "warn"
                  ? "border-warning/30 hover:border-warning/60"
                  : "border-line hover:border-volt/50",
            )}
          >
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl",
                it.tone === "alert" && "bg-sale/12 text-sale",
                it.tone === "warn" && "bg-warning/12 text-warning",
                it.tone === "info" && "bg-volt-soft text-volt",
              )}
              aria-hidden
            >
              <it.icon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[22px] font-semibold leading-none tabular-nums">
                {it.count}
              </span>
              <span className="mt-1 block truncate text-[13px] text-muted">
                {it.text}
              </span>
            </span>
            <ArrowUpRight
              className="size-4 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

type Metric = "revenue" | "orders";

function SalesChart({
  series,
  metric,
}: {
  series: AdminDashboard["series"];
  metric: Metric;
}) {
  const isRev = metric === "revenue";
  const color = isRev ? "var(--volt)" : "#8b5cf6";
  return (
    <div
      className="h-[360px]"
      role="img"
      aria-label={isRev ? "Өдөр бүрийн орлого" : "Өдөр бүрийн захиалгын тоо"}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={series}
          margin={{ top: 8, right: 4, left: 4, bottom: 0 }}
          barCategoryGap="22%"
        >
          <defs>
            <linearGradient id={`bar-${metric}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={1} />
              <stop offset="100%" stopColor={color} stopOpacity={0.55} />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="var(--line)"
            strokeDasharray="3 4"
          />
          <XAxis
            dataKey="date"
            tickFormatter={dayLabel}
            tick={{ fill: "var(--muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
          />
          <YAxis
            tickFormatter={isRev ? shortMNT : undefined}
            allowDecimals={false}
            tick={{ fill: "var(--muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={isRev ? 52 : 32}
          />
          <Tooltip
            cursor={{ fill: "var(--surface)" }}
            contentStyle={tooltipStyle}
            labelFormatter={(v) => String(v)}
            formatter={(value) =>
              isRev ? [formatMNT(Number(value)), "Орлого"] : [value, "Захиалга"]
            }
          />
          <Bar
            dataKey={metric}
            fill={`url(#bar-${metric})`}
            radius={[6, 6, 2, 2]}
            maxBarSize={28}
            isAnimationActive={false}
            minPointSize={2}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function StatusDonut({ counts }: { counts: AdminDashboard["statusCounts"] }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const data = ORDER_STATUSES.map((s) => ({
    status: s,
    value: counts[s],
  })).filter((d) => d.value > 0);
  return (
    <div>
      <div
        className="relative mx-auto size-44"
        role="img"
        aria-label={`Нийт ${total} захиалга`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.length ? data : [{ status: "PENDING", value: 1 }]}
              dataKey="value"
              innerRadius="70%"
              outerRadius="100%"
              paddingAngle={data.length > 1 ? 2 : 0}
              stroke="none"
              isAnimationActive={false}
            >
              {(data.length
                ? data
                : [{ status: "PENDING" as OrderStatus }]
              ).map((d) => (
                <Cell
                  key={d.status}
                  fill={
                    data.length ? STATUS_COLORS[d.status] : "var(--surface-2)"
                  }
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[28px] font-semibold leading-none tabular-nums">
            {total}
          </span>
          <span className="mt-1 text-xs text-muted">захиалга</span>
        </div>
      </div>
      <ul className="mt-5 space-y-1">
        {ORDER_STATUSES.map((s) => (
          <li key={s}>
            <Link
              to={`/admin/orders?status=${s}`}
              className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-surface"
            >
              <span
                className="size-2.5 rounded-full"
                style={{ background: STATUS_COLORS[s] }}
                aria-hidden
              />
              <span className="flex-1">{ORDER_STATUS_LABELS[s]}</span>
              <span className="tabular-nums text-muted">{counts[s]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function DashboardPage() {
  usePageTitle("Хянах самбар");
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [metric, setMetric] = useState<Metric>("revenue");
  const { data, isPending, isFetching } = useAdminDashboard(days);
  const { data: me } = useAdminMe();
  const now = new Date();
  const firstName = me?.name.split(/\s+/)[0] ?? "";
  const maxTop = Math.max(
    1,
    ...(data?.topProducts.map((p) => p.revenue) ?? [1]),
  );

  const today = data?.series.at(-1);

  return (
    <>
      {/* Мэндчилгээ + үндсэн орлого */}
      <section className="relative mb-5 overflow-hidden rounded-3xl bg-[#0b0d12] p-6 text-white ring-1 ring-inset ring-white/10 sm:p-8">
        <div
          className="pointer-events-none absolute -right-24 -top-32 size-[28rem] rounded-full bg-[#2f6bff]/25 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-40 left-1/3 size-80 rounded-full bg-[#8b5cf6]/15 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.18] [background-image:radial-gradient(rgba(255,255,255,0.35)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_left,black,transparent_70%)]"
          aria-hidden
        />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-white/55">
              {WEEKDAYS[now.getDay()]}, {MONTHS[now.getMonth()]}ын{" "}
              {now.getDate()}
            </p>
            <h1 className="mt-1 text-[26px] font-semibold leading-tight tracking-[-0.035em] sm:text-[30px]">
              {greeting()}
              {firstName ? `, ${firstName}` : ""}
            </h1>
          </div>
          <div
            role="radiogroup"
            aria-label="Хугацаа"
            className="flex rounded-full bg-white/[0.07] p-1 ring-1 ring-inset ring-white/10"
          >
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={days === r}
                onClick={() => setDays(r)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                  days === r
                    ? "bg-white text-[#0b0d12]"
                    : "text-white/65 hover:text-white",
                )}
              >
                {r} хоног
              </button>
            ))}
          </div>
        </div>

        {isPending || !data ? (
          <Skeleton className="relative mt-8 h-24 w-80 rounded-2xl bg-white/10" />
        ) : (
          <div className="relative mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div>
              <p className="text-[13px] text-white/55">
                Сүүлийн {days} хоногийн орлого
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <p className="text-[40px] font-semibold leading-none tracking-[-0.04em] tabular-nums sm:text-[52px]">
                  {formatMNT(data.kpis.revenue)}
                </p>
                <DarkDelta
                  current={data.kpis.revenue}
                  previous={data.kpis.revenuePrev}
                />
              </div>
              <p className="mt-3 text-[13.5px] text-white/55">
                Өмнөх {days} хоногт {formatMNT(data.kpis.revenuePrev)}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 sm:min-w-[340px]">
              <div className="rounded-2xl bg-white/[0.06] px-4 py-3 ring-1 ring-inset ring-white/10">
                <dt className="text-[12.5px] text-white/55">
                  Өнөөдрийн орлого
                </dt>
                <dd className="mt-1 text-[19px] font-semibold tabular-nums">
                  {formatMNT(today?.revenue ?? 0)}
                </dd>
              </div>
              <div className="rounded-2xl bg-white/[0.06] px-4 py-3 ring-1 ring-inset ring-white/10">
                <dt className="text-[12.5px] text-white/55">
                  Өнөөдрийн захиалга
                </dt>
                <dd className="mt-1 text-[19px] font-semibold tabular-nums">
                  {today?.orders ?? 0}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </section>

      {isPending || !data ? (
        <div className="space-y-4" aria-busy="true">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-36 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      ) : (
        <div className={cn("transition-opacity", isFetching && "opacity-70")}>
          <Tasks data={data} />

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi
              label="Төлөгдсөн захиалга"
              value={data.kpis.orders.toLocaleString("en-US")}
              icon={<ReceiptText className="size-4" />}
              color="#8b5cf6"
              delta={
                <Delta
                  current={data.kpis.orders}
                  previous={data.kpis.ordersPrev}
                />
              }
              spark={data.series.map((d) => d.orders)}
            />
            <Kpi
              label="Дундаж захиалга"
              value={formatMNT(data.kpis.avgOrder)}
              icon={<ShoppingBag className="size-4" />}
              color="#12805c"
              spark={data.series.map((d) =>
                d.orders ? d.revenue / d.orders : 0,
              )}
            />
            <Kpi
              label="Шинэ хэрэглэгч"
              value={data.kpis.newCustomers.toLocaleString("en-US")}
              icon={<UserPlus className="size-4" />}
              color="#0e7490"
              delta={
                <Delta
                  current={data.kpis.newCustomers}
                  previous={data.kpis.newCustomersPrev}
                />
              }
            />
            <Kpi
              label="Төлбөр хүлээгдэж буй"
              value={data.statusCounts.PENDING.toLocaleString("en-US")}
              icon={<Clock3 className="size-4" />}
              color="#e07a10"
              footer={
                <Link
                  to="/admin/orders?status=PENDING"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-volt hover:underline"
                >
                  Жагсаалт харах <ArrowRight className="size-3.5" />
                </Link>
              }
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Panel
              title={
                <span className="flex flex-col">
                  <span>Борлуулалт</span>
                  <span className="mt-0.5 text-[13px] font-normal text-muted">
                    Сүүлийн {days} хоног, өдөр бүрээр
                  </span>
                </span>
              }
              actions={
                <div
                  role="radiogroup"
                  aria-label="Үзүүлэлт"
                  className="flex rounded-lg bg-surface p-0.5"
                >
                  {(
                    [
                      ["revenue", "Орлого"],
                      ["orders", "Захиалга"],
                    ] as const
                  ).map(([m, label]) => (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={metric === m}
                      onClick={() => setMetric(m)}
                      className={cn(
                        "rounded-md px-3 py-1 text-[12.5px] font-medium transition-colors",
                        metric === m
                          ? "bg-canvas text-ink shadow-sm"
                          : "text-muted hover:text-ink",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              }
            >
              <SalesChart series={data.series} metric={metric} />
            </Panel>
            <Panel title="Захиалгын төлөв">
              <StatusDonut counts={data.statusCounts} />
            </Panel>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Panel title="Их зарагдсан бараа" bodyClassName="p-0">
              {data.topProducts.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-muted">
                  Энэ хугацаанд борлуулалт алга
                </p>
              ) : (
                <ol>
                  {data.topProducts.slice(0, 5).map((p, i) => (
                    <li
                      key={p.productId ?? p.name}
                      className="flex items-center gap-3 border-b border-line/60 px-5 py-3 last:border-0"
                    >
                      <span className="w-4 text-sm font-medium tabular-nums text-muted">
                        {i + 1}
                      </span>
                      <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-surface">
                        {p.imageUrl && (
                          <img
                            src={assetUrl(p.imageUrl)}
                            alt=""
                            className="size-full object-contain p-1"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        {p.productId ? (
                          <Link
                            to={`/admin/products/${p.productId}`}
                            className="block truncate text-sm font-medium hover:underline"
                          >
                            {p.name}
                          </Link>
                        ) : (
                          <span className="block truncate text-sm font-medium">
                            {p.name}
                          </span>
                        )}
                        <div className="mt-1.5 flex items-center gap-2">
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
                            <span
                              className="block h-full rounded-full bg-volt"
                              style={{
                                width: `${(p.revenue / maxTop) * 100}%`,
                              }}
                            />
                          </span>
                          <span className="w-14 text-right text-xs tabular-nums text-muted">
                            {p.quantity} ш
                          </span>
                        </div>
                      </div>
                      <span className="w-28 text-right text-sm font-semibold tabular-nums">
                        {formatMNT(p.revenue)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>

            <Panel
              title="Нөөц бага"
              actions={
                <Link
                  to="/admin/products?status=low"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-volt hover:underline"
                >
                  Бүгд ({data.lowStockTotal}){" "}
                  <ArrowRight className="size-3.5" />
                </Link>
              }
              bodyClassName="p-0"
            >
              {data.lowStock.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-muted">
                  Бүх барааны нөөц хангалттай
                </p>
              ) : (
                <ul>
                  {data.lowStock.slice(0, 5).map((v) => {
                    const pct =
                      v.threshold > 0
                        ? Math.min(100, (v.stock / v.threshold) * 100)
                        : 0;
                    return (
                      <li
                        key={v.variantId}
                        className="flex items-center gap-3 border-b border-line/60 px-5 py-3 last:border-0"
                      >
                        <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-surface">
                          {v.imageUrl && (
                            <img
                              src={assetUrl(v.imageUrl)}
                              alt=""
                              className="size-full object-contain p-1"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/admin/products/${v.productId}`}
                            className="block truncate text-sm font-medium hover:underline"
                          >
                            {v.productName}
                          </Link>
                          <div className="mt-1.5 flex items-center gap-2">
                            <span
                              className="h-1.5 w-24 overflow-hidden rounded-full bg-surface"
                              aria-hidden
                            >
                              <span
                                className={cn(
                                  "block h-full rounded-full",
                                  v.stock === 0 ? "bg-sale" : "bg-warning",
                                )}
                                style={{ width: `${Math.max(pct, 4)}%` }}
                              />
                            </span>
                            <span className="truncate text-xs text-muted">
                              {v.variantName}
                            </span>
                          </div>
                        </div>
                        <span
                          className={cn(
                            "text-sm font-semibold tabular-nums",
                            v.stock === 0 ? "text-sale" : "text-warning",
                          )}
                        >
                          {v.stock === 0 ? "Дууссан" : `${v.stock} үлдсэн`}
                        </span>
                        <StockAdjust
                          variantId={v.variantId}
                          current={v.stock}
                          label={`${v.productName} ${v.variantName}`}
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>

          <Panel
            className="mt-4"
            title="Сүүлийн захиалгууд"
            actions={
              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-volt hover:underline"
              >
                Бүх захиалга <ArrowRight className="size-3.5" />
              </Link>
            }
            bodyClassName="p-0"
          >
            <div className={table.wrap}>
              <table className={table.table}>
                <thead>
                  <tr>
                    <th className={table.th}>Дугаар</th>
                    <th className={table.th}>Хэрэглэгч</th>
                    <th className={table.th}>Төлбөр</th>
                    <th className={table.th}>Төлөв</th>
                    <th className={table.th}>Огноо</th>
                    <th className={cn(table.th, "text-right")}>Дүн</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((o) => (
                    <tr key={o.id} className={table.row}>
                      <td className={table.td}>
                        <Link
                          to={`/admin/orders/${o.orderNumber}`}
                          className="font-medium tabular-nums hover:underline"
                        >
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className={table.td}>
                        <span className="flex items-center gap-2.5">
                          <span
                            className="flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                            style={{ background: avatarColor(o.customerName) }}
                            aria-hidden
                          >
                            {initials(o.customerName)}
                          </span>
                          <span className="truncate">{o.customerName}</span>
                        </span>
                      </td>
                      <td
                        className={cn(table.td, "whitespace-nowrap text-muted")}
                      >
                        {PAYMENT_METHOD_INFO[o.paymentMethod].label}
                      </td>
                      <td className={table.td}>
                        <OrderStatusBadge status={o.status} />
                      </td>
                      <td
                        className={cn(
                          table.td,
                          "whitespace-nowrap text-muted tabular-nums",
                        )}
                      >
                        {formatDateTime(o.createdAt)}
                      </td>
                      <td className={cn(table.td, table.num, "font-semibold")}>
                        {formatMNT(o.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}
    </>
  );
}
