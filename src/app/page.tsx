"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { AlertTriangle, Boxes, ChartLine, ShoppingCart, TrendingUp, Wallet } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { z } from "zod";
import {
  createOrder,
  createProduct,
  createPurchase,
  createWarehouse,
  formatCurrency,
  getAdvisor,
  getDashboard,
  getForecast,
  getNotifications,
  getPlans,
  getProfitReport,
  getProducts,
  getWarehouses,
  login,
  receivePurchase,
  register,
} from "@/lib/api";
import { useDashboardStore } from "@/store/dashboard-store";

const ranges = [
  { label: "7 Hari", value: "7d" as const },
  { label: "30 Hari", value: "30d" as const },
  { label: "90 Hari", value: "90d" as const },
];

export default function Home() {
  const [token, setToken] = useState<string>(() => {
    if (typeof window === "undefined") {
      return "";
    }
    return window.localStorage.getItem("omnistock_token") ?? "";
  });
  const [tab, setTab] = useState<"dashboard" | "catalog" | "sales" | "purchase">("dashboard");
  const [message, setMessage] = useState("");
  const [purchaseId, setPurchaseId] = useState("");
  const { activeRange, setActiveRange } = useDashboardStore();

  const authSchema = z.object({
    businessName: z.string().min(2),
    fullName: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
  });

  const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
  });

  const warehouseSchema = z.object({
    code: z.string().min(2),
    name: z.string().min(2),
    city: z.string().min(2),
    address: z.string().optional(),
  });

  const productSchema = z.object({
    sku: z.string().min(2),
    name: z.string().min(2),
    variantSku: z.string().min(2),
    variantName: z.string().min(2),
    costPrice: z.coerce.number().min(0),
    salePrice: z.coerce.number().min(0),
    minStock: z.coerce.number().min(0),
    initialStock: z.coerce.number().min(0),
  });

  const registerForm = useForm({ resolver: zodResolver(authSchema) });
  const loginForm = useForm({ resolver: zodResolver(loginSchema) });
  const warehouseForm = useForm({ resolver: zodResolver(warehouseSchema) });
  const productForm = useForm({ resolver: zodResolver(productSchema) });

  const [orderJson, setOrderJson] = useState(`{
  "marketplace": "SHOPEE",
  "customerName": "Pelanggan WhatsApp",
  "shippingFee": 12000,
  "discount": 0,
  "voucher": 0,
  "marketplaceFee": 4500,
  "tax": 1000,
  "orderedAt": "${new Date().toISOString()}",
  "items": []
}`);

  const [purchaseJson, setPurchaseJson] = useState(`{
  "poNumber": "PO-${new Date().getTime()}",
  "supplierName": "Supplier Utama",
  "orderedAt": "${new Date().toISOString()}",
  "items": []
}`);

  const enabled = token.length > 0;

  const dashboardQuery = useQuery({
    queryKey: ["dashboard", activeRange],
    queryFn: getDashboard,
    enabled,
  });

  const forecastQuery = useQuery({
    queryKey: ["forecast", activeRange],
    queryFn: getForecast,
    enabled,
  });

  const warehouseQuery = useQuery({
    queryKey: ["warehouses"],
    queryFn: getWarehouses,
    enabled,
  });

  const productQuery = useQuery({
    queryKey: ["products"],
    queryFn: getProducts,
    enabled,
  });

  const notificationQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: getNotifications,
    enabled,
  });

  const advisorQuery = useQuery({
    queryKey: ["advisor"],
    queryFn: getAdvisor,
    enabled,
  });

  const profitQuery = useQuery({
    queryKey: ["profit-report"],
    queryFn: () => getProfitReport(),
    enabled,
  });

  const plansQuery = useQuery({
    queryKey: ["plans"],
    queryFn: getPlans,
    enabled,
  });

  const primaryWarehouseId = useMemo(() => warehouseQuery.data?.[0]?.id ?? "", [warehouseQuery.data]);

  if (!token) {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-8">
        <section className="rounded-3xl border border-line bg-card/90 p-6 sm:p-8">
          <p className="text-sm font-medium text-muted">OmniStock AI</p>
          <h1 className="mt-2 text-2xl font-semibold sm:text-4xl">Aktivasi Akun Bisnis Anda</h1>
          <p className="mt-2 text-sm text-muted">
            Registrasi owner untuk membuat tenant bisnis, lalu login untuk mengelola stok lintas marketplace.
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <form
            className="rounded-3xl border border-line bg-card p-5"
            onSubmit={registerForm.handleSubmit(async (values) => {
              try {
                const result = await register(values);
                window.localStorage.setItem("omnistock_token", result.accessToken);
                setToken(result.accessToken);
                setMessage("Registrasi berhasil. Anda sudah login.");
              } catch (error) {
                setMessage(error instanceof Error ? error.message : "Registrasi gagal.");
              }
            })}
          >
            <h2 className="text-lg font-semibold">Register Owner</h2>
            <div className="mt-3 grid gap-3">
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Nama bisnis" {...registerForm.register("businessName")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Nama lengkap" {...registerForm.register("fullName")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Email" {...registerForm.register("email")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Password min 8" type="password" {...registerForm.register("password")} />
              <button className="rounded-xl bg-accent px-4 py-2 text-white" type="submit">
                Register
              </button>
            </div>
          </form>

          <form
            className="rounded-3xl border border-line bg-card p-5"
            onSubmit={loginForm.handleSubmit(async (values) => {
              try {
                const result = await login(values);
                window.localStorage.setItem("omnistock_token", result.accessToken);
                setToken(result.accessToken);
                setMessage("Login berhasil.");
              } catch (error) {
                setMessage(error instanceof Error ? error.message : "Login gagal.");
              }
            })}
          >
            <h2 className="text-lg font-semibold">Login</h2>
            <div className="mt-3 grid gap-3">
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Email" {...loginForm.register("email")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Password" type="password" {...loginForm.register("password")} />
              <button className="rounded-xl bg-foreground px-4 py-2 text-background" type="submit">
                Login
              </button>
            </div>
          </form>
        </section>

        {message ? <div className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">{message}</div> : null}
      </main>
    );
  }

  if (
    dashboardQuery.isLoading ||
    forecastQuery.isLoading ||
    warehouseQuery.isLoading ||
    productQuery.isLoading ||
    notificationQuery.isLoading ||
    advisorQuery.isLoading ||
    profitQuery.isLoading ||
    plansQuery.isLoading
  ) {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="animate-pulse rounded-2xl border border-line bg-card px-8 py-6 text-muted">
          Memuat data operasional OmniStock AI...
        </div>
      </main>
    );
  }

  if (
    dashboardQuery.error ||
    forecastQuery.error ||
    warehouseQuery.error ||
    productQuery.error ||
    notificationQuery.error ||
    advisorQuery.error ||
    profitQuery.error ||
    plansQuery.error ||
    !dashboardQuery.data ||
    !forecastQuery.data
  ) {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-8 py-6 text-amber-900">
          Data gagal dimuat. Pastikan API aktif dan Anda sudah login ulang.
        </div>
      </main>
    );
  }

  const { summary, aiInsights, lowStockProducts, dailySales, monthlySales } = dashboardQuery.data;

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-5 sm:px-8 sm:py-8">
      <section className="animate-rise-in rounded-3xl border border-line bg-card/90 p-6 shadow-[0_20px_60px_-45px_rgba(21,37,34,0.55)] sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-muted">OmniStock AI</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-4xl">Dashboard Operasional UMKM</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">
              Satu stok untuk semua marketplace. Kelola operasional toko dan ambil keputusan berbasis AI.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-xl border border-line bg-card px-3 py-2 text-sm"
              onClick={() => {
                window.localStorage.removeItem("omnistock_token");
                setToken("");
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </section>

      <section className="inline-flex flex-wrap gap-2">
        {[
          { key: "dashboard", label: "Dashboard" },
          { key: "catalog", label: "Katalog" },
          { key: "sales", label: "Sales" },
          { key: "purchase", label: "Purchase" },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as typeof tab)}
            className={`rounded-xl px-4 py-2 text-sm ${tab === item.key ? "bg-accent text-white" : "border border-line bg-card text-muted"}`}
          >
            {item.label}
          </button>
        ))}
      </section>

      {tab === "dashboard" ? (
        <>
          <section className="inline-flex rounded-2xl border border-line bg-background p-1">
            {ranges.map((range) => (
              <button
                key={range.value}
                type="button"
                onClick={() => setActiveRange(range.value)}
                className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                  activeRange === range.value ? "bg-accent text-white" : "text-muted hover:bg-card"
                }`}
              >
                {range.label}
              </button>
            ))}
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <KpiCard title="Total Penjualan" value={formatCurrency(summary.totalSalesToday)} icon={<Wallet size={18} />} />
            <KpiCard title="Total Order" value={summary.totalOrdersToday.toLocaleString("id-ID")} icon={<ShoppingCart size={18} />} />
            <KpiCard title="Produk Terjual" value={summary.soldProductsToday.toLocaleString("id-ID")} icon={<Boxes size={18} />} />
            <KpiCard title="Profit" value={formatCurrency(summary.profitToday)} icon={<TrendingUp size={18} />} />
            <KpiCard title="Produk Hampir Habis" value={summary.lowStockCount.toLocaleString("id-ID")} icon={<AlertTriangle size={18} />} warning />
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            <article className="animate-rise-in rounded-3xl border border-line bg-card p-5 lg:col-span-2">
              <div className="mb-4 flex items-center gap-2">
                <ChartLine size={18} className="text-accent" />
                <h2 className="text-lg font-semibold">Penjualan dan Profit Harian</h2>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailySales} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0b6b53" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#0b6b53" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0f4c81" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#0f4c81" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="4 4" stroke="#d7e4df" />
                    <XAxis dataKey="label" tick={{ fill: "#58706a", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#58706a", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                    <Legend />
                    <Area type="monotone" dataKey="sales" name="Penjualan" stroke="#0b6b53" fill="url(#salesGradient)" strokeWidth={2} />
                    <Area type="monotone" dataKey="profit" name="Profit" stroke="#0f4c81" fill="url(#profitGradient)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="animate-rise-in rounded-3xl border border-line bg-card p-5 [animation-delay:130ms]">
              <h2 className="text-lg font-semibold">AI Insight</h2>
              <div className="mt-4 space-y-3">
                {aiInsights.map((insight) => (
                  <div key={insight} className="rounded-2xl border border-emerald-200 bg-accent-soft px-4 py-3 text-sm text-emerald-900">
                    {insight}
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <article className="animate-rise-in rounded-3xl border border-line bg-card p-5 [animation-delay:160ms]">
              <h2 className="text-lg font-semibold">Forecast Restock (AI)</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-muted">
                      <th className="pb-2 pr-4 font-medium">Produk</th>
                      <th className="pb-2 pr-4 font-medium">Sisa</th>
                      <th className="pb-2 pr-4 font-medium">Habis Dalam</th>
                      <th className="pb-2 font-medium">Saran Restock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {forecastQuery.data.map((item) => (
                      <tr key={item.sku} className="border-b border-line/70 last:border-none">
                        <td className="py-3 pr-4">
                          <p className="font-medium">{item.productName}</p>
                          <p className="text-xs text-muted">{item.sku}</p>
                        </td>
                        <td className="py-3 pr-4">{item.currentStock} pcs</td>
                        <td className="py-3 pr-4">{item.daysToStockout} hari</td>
                        <td className="py-3 font-medium text-accent">{item.restockRecommendation} pcs</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>

            <article className="animate-rise-in rounded-3xl border border-line bg-card p-5 [animation-delay:190ms]">
              <h2 className="text-lg font-semibold">Notifikasi</h2>
              <div className="mt-4 space-y-3">
                {notificationQuery.data?.length ? (
                  notificationQuery.data.map((item, index) => (
                    <div key={`${item.title}-${index}`} className="rounded-2xl border border-line bg-background px-4 py-3">
                      <p className="font-medium">{item.title}</p>
                      <p className="text-sm text-muted">{item.message}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted">Belum ada notifikasi kritis.</p>
                )}
              </div>
            </article>
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            <article className="rounded-3xl border border-line bg-card p-5 lg:col-span-2">
              <h2 className="text-lg font-semibold">AI Business Advisor</h2>
              <p className="mt-1 text-xs text-muted">Source: {advisorQuery.data?.source ?? "heuristic"}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {(advisorQuery.data?.recommendations ?? []).map((item) => (
                  <li key={item} className="rounded-xl border border-line bg-background px-3 py-2">{item}</li>
                ))}
              </ul>
              {advisorQuery.data?.liveNarrative ? (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                  {advisorQuery.data.liveNarrative}
                </div>
              ) : null}
            </article>

            <article className="rounded-3xl border border-line bg-card p-5">
              <h2 className="text-lg font-semibold">Profit Snapshot 30 Hari</h2>
              <div className="mt-3 space-y-2 text-sm">
                <p>Revenue: <span className="font-medium">{formatCurrency(profitQuery.data?.revenue ?? 0)}</span></p>
                <p>Profit: <span className="font-medium">{formatCurrency(profitQuery.data?.profit ?? 0)}</span></p>
                <p>Margin: <span className="font-medium">{profitQuery.data?.margin ?? 0}%</span></p>
              </div>
            </article>
          </section>

          <section className="rounded-3xl border border-line bg-card p-5">
            <h2 className="text-lg font-semibold">Paket Subscription</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {(plansQuery.data ?? []).map((plan) => (
                <div key={plan.code} className="rounded-2xl border border-line bg-background p-4">
                  <p className="text-xs text-muted">{plan.code}</p>
                  <p className="mt-1 font-semibold">{plan.name}</p>
                  <p className="mt-2 text-sm text-muted">Produk: {plan.productLimit.toLocaleString("id-ID")}</p>
                  <p className="text-sm text-muted">User: {plan.userLimit.toLocaleString("id-ID")}</p>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {tab === "catalog" ? (
        <section className="grid gap-4 lg:grid-cols-2">
          <form
            className="rounded-3xl border border-line bg-card p-5"
            onSubmit={warehouseForm.handleSubmit(async (values) => {
              try {
                await createWarehouse(values);
                await warehouseQuery.refetch();
                setMessage("Gudang berhasil dibuat.");
                warehouseForm.reset();
              } catch (error) {
                setMessage(error instanceof Error ? error.message : "Gagal membuat gudang.");
              }
            })}
          >
            <h2 className="text-lg font-semibold">Tambah Gudang</h2>
            <div className="mt-3 grid gap-3">
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Kode gudang" {...warehouseForm.register("code")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Nama gudang" {...warehouseForm.register("name")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Kota" {...warehouseForm.register("city")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Alamat" {...warehouseForm.register("address")} />
              <button className="rounded-xl bg-accent px-4 py-2 text-white" type="submit">
                Simpan Gudang
              </button>
            </div>
          </form>

          <form
            className="rounded-3xl border border-line bg-card p-5"
            onSubmit={productForm.handleSubmit(async (values) => {
              try {
                await createProduct({
                  sku: values.sku,
                  name: values.name,
                  costPrice: values.costPrice,
                  salePrice: values.salePrice,
                  weightGram: 0,
                  variants: [
                    {
                      variantSku: values.variantSku,
                      variantName: values.variantName,
                      attributes: { default: values.variantName },
                      minStock: values.minStock,
                      initialStock: values.initialStock,
                      warehouseId: primaryWarehouseId || undefined,
                    },
                  ],
                });
                await productQuery.refetch();
                setMessage("Produk berhasil dibuat.");
                productForm.reset();
              } catch (error) {
                setMessage(error instanceof Error ? error.message : "Gagal membuat produk.");
              }
            })}
          >
            <h2 className="text-lg font-semibold">Tambah Produk + Varian</h2>
            <div className="mt-3 grid gap-3">
              <input className="rounded-xl border border-line px-3 py-2" placeholder="SKU Master" {...productForm.register("sku")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Nama Produk" {...productForm.register("name")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="SKU Varian" {...productForm.register("variantSku")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Nama Varian" {...productForm.register("variantName")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Harga Modal" type="number" {...productForm.register("costPrice")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Harga Jual" type="number" {...productForm.register("salePrice")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Minimum Stock" type="number" {...productForm.register("minStock")} />
              <input className="rounded-xl border border-line px-3 py-2" placeholder="Initial Stock" type="number" {...productForm.register("initialStock")} />
              <button className="rounded-xl bg-foreground px-4 py-2 text-background" type="submit">
                Simpan Produk
              </button>
            </div>
          </form>

          <article className="rounded-3xl border border-line bg-card p-5 lg:col-span-2">
            <h2 className="text-lg font-semibold">Data Gudang & Produk</h2>
            <p className="mt-2 text-sm text-muted">Gudang: {warehouseQuery.data?.length ?? 0} | Produk: {productQuery.data?.length ?? 0}</p>
          </article>
        </section>
      ) : null}

      {tab === "sales" ? (
        <section className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-3xl border border-line bg-card p-5">
            <h2 className="text-lg font-semibold">Input Order (JSON)</h2>
            <p className="mt-2 text-xs text-muted">Isi array items dengan productId, variantSku, warehouseId, quantity, unitPrice, unitCost.</p>
            <textarea
              className="mt-3 h-72 w-full rounded-xl border border-line px-3 py-2 font-mono text-xs"
              aria-label="Input JSON order"
              title="Input JSON order"
              placeholder="Masukkan payload JSON order"
              value={orderJson}
              onChange={(event) => setOrderJson(event.target.value)}
            />
            <button
              type="button"
              className="mt-3 rounded-xl bg-accent px-4 py-2 text-white"
              onClick={async () => {
                try {
                  await createOrder(JSON.parse(orderJson));
                  await Promise.all([dashboardQuery.refetch(), forecastQuery.refetch(), notificationQuery.refetch()]);
                  setMessage("Order berhasil diproses.");
                } catch (error) {
                  setMessage(error instanceof Error ? error.message : "Gagal membuat order.");
                }
              }}
            >
              Proses Order
            </button>
          </article>

          <article className="rounded-3xl border border-line bg-card p-5">
            <h2 className="text-lg font-semibold">Low Stock Cepat</h2>
            <div className="mt-3 space-y-2">
              {dashboardQuery.data.lowStockProducts.map((item) => (
                <div key={item.sku} className="rounded-xl border border-line px-3 py-2 text-sm">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-muted">{item.sku} - {item.stock}/{item.minStock}</p>
                </div>
              ))}
            </div>
          </article>
        </section>
      ) : null}

      {tab === "purchase" ? (
        <section className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-3xl border border-line bg-card p-5">
            <h2 className="text-lg font-semibold">Buat Purchase Order (JSON)</h2>
            <textarea
              className="mt-3 h-72 w-full rounded-xl border border-line px-3 py-2 font-mono text-xs"
              aria-label="Input JSON purchase order"
              title="Input JSON purchase order"
              placeholder="Masukkan payload JSON purchase order"
              value={purchaseJson}
              onChange={(event) => setPurchaseJson(event.target.value)}
            />
            <button
              type="button"
              className="mt-3 rounded-xl bg-accent px-4 py-2 text-white"
              onClick={async () => {
                try {
                  const po = await createPurchase(JSON.parse(purchaseJson));
                  setPurchaseId(po.id);
                  setMessage(`PO dibuat: ${po.poNumber}`);
                } catch (error) {
                  setMessage(error instanceof Error ? error.message : "Gagal membuat PO.");
                }
              }}
            >
              Buat PO
            </button>
          </article>

          <article className="rounded-3xl border border-line bg-card p-5">
            <h2 className="text-lg font-semibold">Receive PO</h2>
            <input
              className="mt-3 w-full rounded-xl border border-line px-3 py-2"
              placeholder="Purchase ID"
              value={purchaseId}
              onChange={(event) => setPurchaseId(event.target.value)}
            />
            <button
              type="button"
              className="mt-3 rounded-xl bg-foreground px-4 py-2 text-background"
              onClick={async () => {
                try {
                  await receivePurchase(purchaseId);
                  await Promise.all([dashboardQuery.refetch(), forecastQuery.refetch(), notificationQuery.refetch()]);
                  setMessage("PO berhasil diterima, stok bertambah.");
                } catch (error) {
                  setMessage(error instanceof Error ? error.message : "Gagal receive PO.");
                }
              }}
            >
              Receive
            </button>
          </article>
        </section>
      ) : null}

      {message ? <section className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">{message}</section> : null}
    </main>
  );
}

function KpiCard({
  title,
  value,
  icon,
  warning = false,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  warning?: boolean;
}) {
  return (
    <article className="animate-rise-in rounded-2xl border border-line bg-card p-4 [animation-delay:90ms]">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-muted">{title}</p>
        <span className={`rounded-lg p-2 ${warning ? "bg-amber-100 text-amber-700" : "bg-accent-soft text-accent"}`}>{icon}</span>
      </div>
      <p className="text-xl font-semibold leading-tight sm:text-2xl">{value}</p>
    </article>
  );
}
