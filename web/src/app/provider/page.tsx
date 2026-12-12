"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, mediaUrl, uploadImage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  AnimalType,
  CATEGORIES,
  DailySheet,
  DueDto,
  OrderDto,
  ProductCategory,
  ProductDto,
  ProviderDashboard,
  ProviderDetail,
  ProviderMonthly,
  SubscriptionDto,
  Unit,
  UNIT_LABEL,
} from "@/lib/types";
import { Bell, Check, Plus, Trash2, X } from "lucide-react";

type Tab = "SHEET" | "REQUESTS" | "PRODUCTS" | "ANIMALS" | "KHATA" | "REPORTS";

export default function ProviderPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("SHEET");
  const [dash, setDash] = useState<ProviderDashboard | null>(null);
  const [profile, setProfile] = useState<ProviderDetail | null>(null);
  const [sheet, setSheet] = useState<DailySheet | null>(null);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [subs, setSubs] = useState<SubscriptionDto[]>([]);
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [dues, setDues] = useState<DueDto[]>([]);
  const [monthly, setMonthly] = useState<ProviderMonthly | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Add Product form
  const [pName, setPName] = useState("");
  const [pCat, setPCat] = useState<ProductCategory>("MILK");
  const [pUnit, setPUnit] = useState<Unit>("LITRE");
  const [pPrice, setPPrice] = useState("80");
  const [pCap, setPCap] = useState("50");
  const [pMonthDisc, setPMonthDisc] = useState("5");
  const [pQual, setPQual] = useState("");
  const [pPhoto, setPPhoto] = useState("");
  const [uploading, setUploading] = useState(false);

  // Add Animal form
  const [aType, setAType] = useState<AnimalType>("COW");
  const [aBreed, setABreed] = useState("");
  const [aCount, setACount] = useState("5");
  const [aNotes, setANotes] = useState("");

  const loadAll = async () => {
    try {
      const [d, pr, sh, o, s, prods, du, mon] = await Promise.all([
        api<ProviderDashboard>("/api/provider/dashboard"),
        api<ProviderDetail>("/api/provider/profile"),
        api<DailySheet>("/api/provider/deliveries"),
        api<OrderDto[]>("/api/provider/orders"),
        api<SubscriptionDto[]>("/api/provider/subscriptions"),
        api<ProductDto[]>("/api/provider/products"),
        api<DueDto[]>("/api/provider/dues"),
        api<ProviderMonthly>("/api/provider/reports/monthly"),
      ]);
      setDash(d);
      setProfile(pr);
      setSheet(sh);
      setOrders(o);
      setSubs(s);
      setProducts(prods);
      setDues(du);
      setMonthly(mon);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Could not load provider panel");
    }
  };

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "PROVIDER")) router.push("/login");
    if (user?.role === "PROVIDER") loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const markDelivery = async (id: number, status: "DELIVERED" | "SKIPPED") => {
    await api(`/api/provider/deliveries/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    setMsg(`Marked as ${status}`);
    loadAll();
  };

  const decideOrder = async (id: number, action: "confirm" | "reject") => {
    setErr("");
    try {
      await api(`/api/provider/orders/${id}/${action}`, { method: "POST", body: JSON.stringify({}) });
      setMsg(`Order ${action}ed`);
      loadAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  };

  const decideSub = async (id: number, action: "accept" | "reject") => {
    setErr("");
    try {
      await api(`/api/provider/subscriptions/${id}/${action}`, { method: "POST", body: JSON.stringify({}) });
      setMsg(`Plan ${action}ed`);
      loadAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  };

  const addProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/api/provider/products", {
      method: "POST",
      body: JSON.stringify({
        name: pName,
        category: pCat,
        unit: pUnit,
        pricePerUnit: Number(pPrice),
        dailyCapacity: Number(pCap),
        monthlyDiscountPct: Number(pMonthDisc),
        qualityInfo: pQual,
        photoUrl: pPhoto || undefined,
      }),
    });
    setPName("");
    setPQual("");
    setPPhoto("");
    setMsg("Product added!");
    loadAll();
  };

  const handleNewPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr("");
    try {
      const url = await uploadImage(file);
      setPPhoto(url);
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const changeProductPhoto = async (productId: number, file?: File) => {
    if (!file) return;
    setErr("");
    try {
      const url = await uploadImage(file);
      await api(`/api/provider/products/${productId}/photo`, {
        method: "PATCH",
        body: JSON.stringify({ photoUrl: url }),
      });
      setMsg("Product photo updated!");
      loadAll();
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : "Photo update failed");
    }
  };

  const updateStock = async (id: number, current: number) => {
    const val = window.prompt("New daily available stock:", String(current));
    if (val === null) return;
    await api(`/api/provider/products/${id}/stock`, { method: "PATCH", body: JSON.stringify({ dailyCapacity: Number(val) }) });
    setMsg("Daily stock updated!");
    loadAll();
  };

  const addAnimal = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/api/provider/animals", {
      method: "POST",
      body: JSON.stringify({ type: aType, breed: aBreed, count: Number(aCount), notes: aNotes }),
    });
    setABreed("");
    setANotes("");
    setMsg("Animal added!");
    loadAll();
  };

  const deleteAnimal = async (id: number) => {
    await api(`/api/provider/animals/${id}`, { method: "DELETE" });
    loadAll();
  };

  const recordCash = async (customerId: number, defaultAmt: number) => {
    const val = window.prompt("Cash received (₹):", String(Math.max(defaultAmt, 0)));
    if (!val) return;
    await api("/api/provider/payments/cash", {
      method: "POST",
      body: JSON.stringify({ customerId, amount: Number(val), note: "Cash collected" }),
    });
    setMsg("Cash payment recorded & customer notified!");
    loadAll();
  };

  const sendReminder = async (customerId: number) => {
    await api(`/api/provider/reminders/${customerId}`, { method: "POST" });
    setMsg("SMS + WhatsApp payment reminder sent!");
  };

  const changeFarmPhoto = async (file?: File) => {
    if (!file) return;
    setErr("");
    try {
      const url = await uploadImage(file);
      await api("/api/provider/profile/photo", { method: "PATCH", body: JSON.stringify({ photoUrl: url }) });
      setMsg("Farm photo updated!");
      loadAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Could not upload farm photo");
    }
  };

  if (authLoading || !dash) return <div className="p-8 text-center text-gray-500">Loading provider dashboard...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {profile?.photoUrl && (
            <img src={mediaUrl(profile.photoUrl)} alt={dash.farmName} className="w-16 h-16 rounded-2xl object-cover border border-green-200" />
          )}
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">{dash.farmName}</h1>
            <p className="text-xs text-gray-500">{profile?.address}, {profile?.city} · Radius {profile?.deliveryRadiusKm} km</p>
          </div>
        </div>
        <label className="cursor-pointer self-start sm:self-auto px-3.5 py-2 rounded-xl border border-green-200 bg-white hover:bg-green-50 text-brand-700 text-xs font-semibold">
          Change Farm Photo
          <input type="file" accept="image/*" className="hidden" onChange={(e) => changeFarmPhoto(e.target.files?.[0])} />
        </label>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {[
          ["Today Stops", dash.todayStops, "bg-white"],
          ["Today Value", `₹${dash.todayAmount}`, "bg-white"],
          ["Pending Orders", dash.pendingOrders, dash.pendingOrders > 0 ? "bg-amber-50 border-amber-200" : "bg-white"],
          ["Pending Plans", dash.pendingSubscriptions, dash.pendingSubscriptions > 0 ? "bg-amber-50 border-amber-200" : "bg-white"],
          ["Active Plans", dash.activeSubscriptions, "bg-green-50 border-green-200"],
          ["Pending Dues", `₹${dash.outstandingDues}`, "bg-red-50 border-red-200"],
        ].map(([label, val, cls]) => (
          <div key={String(label)} className={`p-3.5 rounded-2xl border ${cls}`}>
            <div className="text-[11px] text-gray-500 font-medium">{label}</div>
            <div className="text-xl font-extrabold text-gray-900 mt-0.5">{val}</div>
          </div>
        ))}
      </div>

      {msg && <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-brand-700 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{err}</div>}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-3">
        {(
          [
            ["SHEET", "Today's Delivery Sheet"],
            ["REQUESTS", `Requests (${dash.pendingOrders + dash.pendingSubscriptions})`],
            ["PRODUCTS", `Products & Stock (${products.length})`],
            ["ANIMALS", `Animals (${profile?.animals.length || 0})`],
            ["KHATA", "Customer Dues & Cash"],
            ["REPORTS", "Monthly Report"],
          ] as [Tab, string][]
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
              tab === k ? "bg-brand-500 text-white" : "bg-white border text-gray-700 hover:bg-green-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* DAILY SHEET */}
      {tab === "SHEET" && sheet && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border p-4">
            <h2 className="text-sm font-bold text-gray-700 mb-2">Total Stock Needed Today ({sheet.date})</h2>
            <div className="flex flex-wrap gap-2">
              {sheet.productTotals.map((t) => (
                <div key={t.productId} className="px-3 py-1.5 rounded-xl bg-green-50 border border-green-200 text-xs font-semibold text-brand-700">
                  {t.productName}: {t.quantity} {UNIT_LABEL[t.unit]} (₹{t.amount})
                </div>
              ))}
              {sheet.productTotals.length === 0 && <span className="text-xs text-gray-500">No deliveries scheduled today.</span>}
            </div>
          </div>
          <div className="space-y-2.5">
            {sheet.deliveries.map((d) => (
              <div key={d.id} className="bg-white rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm">
                    {d.customerName || d.customerPhone} · <span className="text-brand-700">{d.productName} ({d.quantity} {UNIT_LABEL[d.unit]})</span>
                  </div>
                  <div className="text-xs text-gray-500">{d.slot} · {d.address || "No address"} · ₹{d.amount}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-gray-100">{d.status}</span>
                  {d.status !== "DELIVERED" && (
                    <button onClick={() => markDelivery(d.id, "DELIVERED")} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-500 text-white text-xs font-semibold">
                      <Check className="w-3.5 h-3.5" /> Delivered
                    </button>
                  )}
                  {d.status !== "SKIPPED" && (
                    <button onClick={() => markDelivery(d.id, "SKIPPED")} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold text-gray-600">
                      <X className="w-3.5 h-3.5" /> Skip
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REQUESTS */}
      {tab === "REQUESTS" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-3">
            <h2 className="font-bold text-gray-800">Next-Day Order Requests</h2>
            {orders.map((o) => (
              <div key={o.id} className="bg-white rounded-2xl border p-4 space-y-2">
                <div className="flex justify-between text-sm font-bold">
                  <span>{o.productName} × {o.quantity} {UNIT_LABEL[o.unit]}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100">{o.status}</span>
                </div>
                <p className="text-xs text-gray-600">Customer: {o.customerName || o.customerPhone} · Date: {o.deliveryDate} ({o.slot}) · ₹{o.amount}</p>
                {o.status === "REQUESTED" && (
                  <div className="flex gap-2 pt-1">
                    <button onClick={() => decideOrder(o.id, "confirm")} className="px-3 py-1.5 rounded-xl bg-brand-500 text-white text-xs font-semibold">Confirm Available</button>
                    <button onClick={() => decideOrder(o.id, "reject")} className="px-3 py-1.5 rounded-xl border border-red-200 text-red-600 text-xs font-semibold">Not Available</button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <h2 className="font-bold text-gray-800">Subscription Plan Requests</h2>
            {subs.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl border p-4 space-y-2">
                <div className="flex justify-between text-sm font-bold">
                  <span>{s.productName} ({s.planType})</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100">{s.status}</span>
                </div>
                <p className="text-xs text-gray-600">{s.customerName || s.customerPhone} · {s.quantity} {UNIT_LABEL[s.unit]}/{s.slot} · {s.startDate} → {s.endDate}</p>
                {s.status === "PENDING" && (
                  <div className="flex gap-2 pt-1">
                    <button onClick={() => decideSub(s.id, "accept")} className="px-3 py-1.5 rounded-xl bg-brand-500 text-white text-xs font-semibold">Accept Plan</button>
                    <button onClick={() => decideSub(s.id, "reject")} className="px-3 py-1.5 rounded-xl border border-red-200 text-red-600 text-xs font-semibold">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PRODUCTS & STOCK */}
      {tab === "PRODUCTS" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form onSubmit={addProduct} className="bg-white rounded-2xl border p-5 space-y-3 h-fit">
            <h2 className="font-bold flex items-center gap-1"><Plus className="w-4 h-4" /> Add Product</h2>
            <input required value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Product Name (e.g. Gir Cow Milk, Eggs)" className="w-full border rounded-xl px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <select value={pCat} onChange={(e) => setPCat(e.target.value as ProductCategory)} className="border rounded-xl px-2 py-2 text-xs">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={pUnit} onChange={(e) => setPUnit(e.target.value as Unit)} className="border rounded-xl px-2 py-2 text-xs">
                {Object.keys(UNIT_LABEL).map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input required type="number" value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder="Price ₹" className="border rounded-xl px-2 py-2 text-xs" />
              <input required type="number" value={pCap} onChange={(e) => setPCap(e.target.value)} placeholder="Daily Stock" className="border rounded-xl px-2 py-2 text-xs" />
              <input type="number" value={pMonthDisc} onChange={(e) => setPMonthDisc(e.target.value)} placeholder="Month % off" className="border rounded-xl px-2 py-2 text-xs" />
            </div>
            <input value={pQual} onChange={(e) => setPQual(e.target.value)} placeholder="Quality info (e.g. Fat 5%, A2)" className="w-full border rounded-xl px-3 py-2 text-sm" />
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-600">Product Photo (JPG/PNG, max 5MB)</label>
              <input type="file" accept="image/*" onChange={handleNewPhoto} className="w-full text-xs" />
              {uploading && <p className="text-xs text-blue-600">Uploading photo...</p>}
              {pPhoto && <img src={mediaUrl(pPhoto)} alt="Preview" className="w-20 h-20 rounded-xl object-cover border" />}
            </div>
            <button disabled={uploading} className="w-full py-2 rounded-xl bg-brand-500 text-white text-sm font-semibold disabled:opacity-60">Add Product</button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {products.map((p) => (
              <div key={p.id} className="bg-white rounded-2xl border p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {p.photoUrl && (
                    <img src={mediaUrl(p.photoUrl)} alt={p.name} className="w-16 h-16 rounded-xl object-cover border border-green-100 shrink-0" />
                  )}
                  <div>
                    <div className="font-bold">{p.name} <span className="text-xs font-normal text-gray-500">({p.category})</span></div>
                    <div className="text-xs text-gray-600">
                      ₹{p.pricePerUnit} / {UNIT_LABEL[p.unit]} · Daily Stock: <strong>{p.dailyCapacity}</strong> · Tomorrow Free: <strong>{p.availableTomorrow}</strong>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-green-50 text-brand-700 text-xs font-semibold">
                    Photo
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => changeProductPhoto(p.id, e.target.files?.[0])} />
                  </label>
                  <button onClick={() => updateStock(p.id, p.dailyCapacity)} className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold">
                    Update Stock
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ANIMALS */}
      {tab === "ANIMALS" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <form onSubmit={addAnimal} className="bg-white rounded-2xl border p-5 space-y-3 h-fit">
            <h2 className="font-bold">Add Cow / Animal</h2>
            <select value={aType} onChange={(e) => setAType(e.target.value as AnimalType)} className="w-full border rounded-xl px-3 py-2 text-sm">
              {["COW", "BUFFALO", "GOAT", "HEN", "DUCK", "OTHER"].map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
            <input value={aBreed} onChange={(e) => setABreed(e.target.value)} placeholder="Breed (e.g. Gir, Murrah, Gavran)" className="w-full border rounded-xl px-3 py-2 text-sm" />
            <input type="number" min={1} value={aCount} onChange={(e) => setACount(e.target.value)} placeholder="Count" className="w-full border rounded-xl px-3 py-2 text-sm" />
            <input value={aNotes} onChange={(e) => setANotes(e.target.value)} placeholder="Notes" className="w-full border rounded-xl px-3 py-2 text-sm" />
            <button className="w-full py-2 rounded-xl bg-brand-500 text-white text-sm font-semibold">Save Animal</button>
          </form>
          <div className="md:col-span-2 space-y-2.5">
            {profile?.animals.map((a) => (
              <div key={a.id} className="bg-white rounded-2xl border p-4 flex items-center justify-between">
                <div>
                  <div className="font-bold">{a.count} × {a.breed} {a.type}</div>
                  {a.notes && <div className="text-xs text-gray-500">{a.notes}</div>}
                </div>
                <button onClick={() => deleteAnimal(a.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KHATA & DUES */}
      {tab === "KHATA" && (
        <div className="space-y-3">
          {dues.map((d) => (
            <div key={d.customerId} className="bg-white rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-bold">{d.customerName || d.customerPhone} <span className="text-xs font-normal text-gray-500">(+91 {d.customerPhone})</span></div>
                <div className="text-sm">Pending Dues: <strong className={d.balance > 0 ? "text-red-600" : "text-brand-700"}>₹{d.balance}</strong></div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => recordCash(d.customerId, d.balance)} className="px-3 py-1.5 rounded-xl bg-brand-500 text-white text-xs font-semibold">
                  Record Cash Payment
                </button>
                {d.balance > 0 && (
                  <button onClick={() => sendReminder(d.customerId)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                    <Bell className="w-3.5 h-3.5" /> Send SMS/WhatsApp Reminder
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* REPORTS */}
      {tab === "REPORTS" && monthly && (
        <div className="bg-white rounded-2xl border p-6 space-y-5">
          <h2 className="text-lg font-bold">Monthly Report — {monthly.month}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div className="p-4 rounded-xl bg-gray-50">Delivered Value<div className="text-xl font-extrabold">₹{monthly.deliveredAmount}</div></div>
            <div className="p-4 rounded-xl bg-green-50">Collected (Cash/Online)<div className="text-xl font-extrabold">₹{monthly.collected}</div><div className="text-xs text-gray-500">Cash ₹{monthly.collectedCash} · Online ₹{monthly.collectedOnline}</div></div>
            <div className="p-4 rounded-xl bg-blue-50">Platform Fee (2%)<div className="text-xl font-extrabold">₹{monthly.platformFees}</div></div>
            <div className="p-4 rounded-xl bg-red-50">Outstanding Dues<div className="text-xl font-extrabold">₹{monthly.outstandingDues}</div></div>
          </div>
          <div>
            <h3 className="font-bold text-sm mb-2">Product-wise Sales</h3>
            <div className="divide-y text-sm">
              {monthly.productTotals.map((t) => (
                <div key={t.productId} className="py-2 flex justify-between">
                  <span>{t.productName} ({t.quantity} {UNIT_LABEL[t.unit]})</span>
                  <strong>₹{t.amount}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
