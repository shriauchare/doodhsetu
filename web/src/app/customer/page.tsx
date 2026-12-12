"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, mediaUrl, uploadImage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  AuthResponse,
  CustomerBill,
  DeliveryDto,
  KhataDto,
  OnlinePaymentOrder,
  OrderDto,
  SubscriptionDto,
  UNIT_LABEL,
} from "@/lib/types";
import { Calendar, CreditCard, MessageCircle, PauseCircle, Printer, Store } from "lucide-react";

type Tab = "PLANS" | "ORDERS" | "CALENDAR" | "KHATA" | "WHATSAPP" | "PROVIDER";

export default function CustomerPage() {
  const { user, loading: authLoading, saveAuth, refresh } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("PLANS");
  const [subs, setSubs] = useState<SubscriptionDto[]>([]);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [deliveries, setDeliveries] = useState<DeliveryDto[]>([]);
  const [khatas, setKhatas] = useState<KhataDto[]>([]);
  const [bill, setBill] = useState<CustomerBill | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Pause modal
  const [pauseSubId, setPauseSubId] = useState<number | null>(null);
  const [pauseFrom, setPauseFrom] = useState("");
  const [pauseTo, setPauseTo] = useState("");
  const [pauseReason, setPauseReason] = useState("Going out of town");

  // WhatsApp simulator
  const [waMsg, setWaMsg] = useState("menu");
  const [waLog, setWaLog] = useState<{ from: "you" | "bot"; text: string }[]>([]);

  // Become provider form
  const [farmName, setFarmName] = useState("");
  const [farmAddress, setFarmAddress] = useState("");
  const [farmCity, setFarmCity] = useState("Pune");
  const [farmLat, setFarmLat] = useState("18.5204");
  const [farmLng, setFarmLng] = useState("73.8567");
  const [farmRadius, setFarmRadius] = useState("8");

  const loadAll = async () => {
    try {
      const [s, o, d, k] = await Promise.all([
        api<SubscriptionDto[]>("/api/customer/subscriptions"),
        api<OrderDto[]>("/api/customer/orders"),
        api<DeliveryDto[]>("/api/customer/deliveries"),
        api<KhataDto[]>("/api/customer/khata"),
      ]);
      setSubs(s);
      setOrders(o);
      setDeliveries(d);
      setKhatas(k);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to load data");
    }
  };

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    if (user) loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const pausePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pauseSubId) return;
    setErr("");
    try {
      await api(`/api/customer/subscriptions/${pauseSubId}/pause`, {
        method: "POST",
        body: JSON.stringify({ fromDate: pauseFrom, toDate: pauseTo, reason: pauseReason }),
      });
      setPauseSubId(null);
      setMsg("Plan paused! End date automatically extended by paused days.");
      loadAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to pause");
    }
  };

  const cancelSub = async (id: number) => {
    await api(`/api/customer/subscriptions/${id}/cancel`, { method: "POST" });
    setMsg("Subscription cancelled.");
    loadAll();
  };

  const cancelOrder = async (id: number) => {
    await api(`/api/customer/orders/${id}/cancel`, { method: "POST" });
    setMsg("Order cancelled.");
    loadAll();
  };

  const payOnline = async (providerId: number, amount: number) => {
    setErr("");
    try {
      const init = await api<OnlinePaymentOrder>("/api/customer/payments/online/init", {
        method: "POST",
        body: JSON.stringify({ providerId, amount }),
      });
      if (init.mock) {
        const ok = window.confirm(
          `Mock Razorpay Checkout\n\nPay ₹${init.amount}?\n(Includes 2% platform commission ₹${init.platformFee} auto-split to GavranSetu)`
        );
        if (!ok) return;
        await api("/api/customer/payments/online/verify", {
          method: "POST",
          body: JSON.stringify({
            gatewayOrderId: init.gatewayOrderId,
            gatewayPaymentId: "pay_mock_" + Date.now(),
            signature: "mock_ok",
          }),
        });
        setMsg(`Payment of ₹${init.amount} successful! Khata updated.`);
        loadAll();
      }
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Payment failed");
    }
  };

  const loadBill = async (providerId: number) => {
    const b = await api<CustomerBill>(`/api/customer/bills/${providerId}`);
    setBill(b);
  };

  const sendWa = async (text: string) => {
    if (!user) return;
    setWaLog((l) => [...l, { from: "you", text }]);
    const res = await api<{ reply: string }>("/api/webhooks/whatsapp/simulate", {
      method: "POST",
      body: JSON.stringify({ phone: user.phone, message: text }),
    });
    setWaLog((l) => [...l, { from: "bot", text: res.reply }]);
    loadAll();
  };

  const becomeProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      const res = await api<AuthResponse>("/api/me/become-provider", {
        method: "POST",
        body: JSON.stringify({
          farmName,
          address: farmAddress,
          city: farmCity,
          latitude: Number(farmLat),
          longitude: Number(farmLng),
          deliveryRadiusKm: Number(farmRadius),
        }),
      });
      saveAuth(res);
      router.push("/provider");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Registration failed");
    }
  };

  const changeAvatar = async (file?: File) => {
    if (!file) return;
    setErr("");
    try {
      const url = await uploadImage(file);
      await api("/api/me/photo", { method: "PATCH", body: JSON.stringify({ photoUrl: url }) });
      await refresh();
      setMsg("Profile photo updated!");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Could not upload photo");
    }
  };

  if (authLoading || !user) return <div className="p-8 text-center text-gray-500">Loading...</div>;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {user.photoUrl && (
            <img src={mediaUrl(user.photoUrl)} alt={user.name || user.phone} className="w-14 h-14 rounded-full object-cover border-2 border-brand-500" />
          )}
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Namaste, {user.name || user.phone}</h1>
            <p className="text-xs text-gray-500">
              Mobile: +91 {user.phone} · Referral code: <strong>{user.referralCode}</strong>
            </p>
          </div>
        </div>
        <label className="cursor-pointer self-start sm:self-auto px-3.5 py-2 rounded-xl border border-green-200 bg-white hover:bg-green-50 text-brand-700 text-xs font-semibold">
          Change Profile Photo
          <input type="file" accept="image/*" className="hidden" onChange={(e) => changeAvatar(e.target.files?.[0])} />
        </label>
      </div>

      {msg && <div className="no-print p-3 rounded-xl bg-green-50 border border-green-200 text-brand-700 text-sm">{msg}</div>}
      {err && <div className="no-print p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{err}</div>}

      {/* Tabs */}
      <div className="no-print flex flex-wrap gap-2 border-b pb-3">
        {(
          [
            ["PLANS", `My Plans (${subs.length})`],
            ["ORDERS", `Next-Day Orders (${orders.length})`],
            ["CALENDAR", "Delivery Calendar"],
            ["KHATA", "Khata & Bills"],
            ["WHATSAPP", "WhatsApp Bot"],
            ...(user.role === "CUSTOMER" ? [["PROVIDER", "Become a Provider"]] : []),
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

      {/* PLANS */}
      {tab === "PLANS" && (
        <div className="space-y-3">
          {subs.length === 0 ? (
            <div className="p-8 bg-white rounded-2xl border text-center text-sm text-gray-500">
              No active plans yet. Explore nearby providers to start a daily, weekly, monthly, or yearly plan.
            </div>
          ) : (
            subs.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl border border-green-100 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-gray-900">{s.productName}</span>
                    <span className="text-xs bg-green-100 text-brand-700 px-2 py-0.5 rounded-full font-semibold">{s.status}</span>
                    <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-semibold">{s.planType}</span>
                  </div>
                  <p className="text-xs text-gray-600">
                    {s.providerName} · {s.quantity} {UNIT_LABEL[s.unit]} / {s.slot.toLowerCase()} · ₹{s.dailyAmount}/day ({s.paymentMode})
                  </p>
                  <p className="text-xs text-gray-500">
                    {s.startDate} to {s.endDate} · Est. total ₹{s.estimatedTotal}
                  </p>
                  {s.pauses.length > 0 && (
                    <p className="text-xs text-amber-700">
                      Paused: {s.pauses.map((p) => `${p.fromDate} → ${p.toDate}`).join(", ")}
                    </p>
                  )}
                </div>
                {(s.status === "ACTIVE" || s.status === "PENDING") && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const tmr = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
                        setPauseSubId(s.id);
                        setPauseFrom(tmr);
                        setPauseTo(tmr);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold"
                    >
                      <PauseCircle className="w-3.5 h-3.5" /> Pause / Vacation
                    </button>
                    <button
                      onClick={() => cancelSub(s.id)}
                      className="px-3 py-1.5 rounded-xl border border-red-200 text-red-600 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ORDERS */}
      {tab === "ORDERS" && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div className="p-8 bg-white rounded-2xl border text-center text-sm text-gray-500">No one-time orders yet.</div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="bg-white rounded-2xl border border-green-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold">{o.productName}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100">{o.status}</span>
                  </div>
                  <p className="text-xs text-gray-600 mt-0.5">
                    {o.providerName} · {o.quantity} {UNIT_LABEL[o.unit]} · Delivery on <strong>{o.deliveryDate}</strong> ({o.slot}) · ₹{o.amount}
                  </p>
                  {o.providerNote && <p className="text-xs text-amber-700 mt-0.5">Provider note: {o.providerNote}</p>}
                </div>
                {(o.status === "REQUESTED" || o.status === "CONFIRMED") && (
                  <button onClick={() => cancelOrder(o.id)} className="px-3 py-1.5 rounded-xl border border-red-200 text-red-600 text-xs font-semibold">
                    Cancel
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* CALENDAR */}
      {tab === "CALENDAR" && (() => {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const firstDow = new Date(year, month, 1).getDay();
        const byDay: Record<number, DeliveryDto[]> = {};
        deliveries.forEach((d) => {
          const dayNum = Number(d.deliveryDate.slice(8, 10));
          (byDay[dayNum] ||= []).push(d);
        });
        const deliveredCount = deliveries.filter((d) => d.status === "DELIVERED").length;
        const scheduledCount = deliveries.filter((d) => d.status === "SCHEDULED").length;
        const skippedCount = deliveries.filter((d) => d.status === "SKIPPED").length;

        return (
          <div className="bg-white rounded-2xl border p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold flex items-center gap-2">
                <Calendar className="w-4 h-4 text-brand-500" />
                {now.toLocaleString("default", { month: "long", year: "numeric" })} Milk Calendar
              </h2>
              <div className="flex gap-3 text-xs font-semibold">
                <span className="text-brand-700">🟢 Delivered ({deliveredCount})</span>
                <span className="text-blue-700">🔵 Scheduled ({scheduledCount})</span>
                <span className="text-red-600">🔴 Skipped ({skippedCount})</span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-gray-500">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((w) => <div key={w}>{w}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDow }).map((_, i) => <div key={`e-${i}`} />)}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const items = byDay[day] || [];
                const hasDel = items.some((x) => x.status === "DELIVERED");
                const hasSch = items.some((x) => x.status === "SCHEDULED");
                const hasSkip = items.some((x) => x.status === "SKIPPED");
                const cls = hasDel
                  ? "bg-green-50 border-green-300 text-brand-700"
                  : hasSch
                  ? "bg-blue-50 border-blue-200 text-blue-800"
                  : hasSkip
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-gray-50/60 border-gray-100 text-gray-500";
                return (
                  <div key={day} className={`rounded-xl border p-1.5 min-h-[58px] text-left ${cls}`}>
                    <div className="text-xs font-bold">{day}</div>
                    {items.map((it) => (
                      <div key={it.id} className="text-[10px] leading-tight truncate">
                        {it.status === "DELIVERED" ? "🟢" : it.status === "SKIPPED" ? "🔴" : "🔵"} {it.quantity}{UNIT_LABEL[it.unit]}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* KHATA & BILLS */}
      {tab === "KHATA" && (
        <div className="space-y-4">
          {khatas.length === 0 ? (
            <div className="p-8 bg-white rounded-2xl border text-center text-sm text-gray-500">No khata entries yet.</div>
          ) : (
            khatas.map((k) => (
              <div key={k.providerId} className="no-print bg-white rounded-2xl border border-green-100 p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-lg">{k.providerName}</h3>
                    <p className="text-sm">
                      Current Balance Due:{" "}
                      <strong className={k.balance > 0 ? "text-red-600" : "text-brand-700"}>₹{k.balance}</strong>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => loadBill(k.providerId)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold hover:bg-gray-50"
                    >
                      <Printer className="w-3.5 h-3.5" /> Monthly Bill
                    </button>
                    {k.balance > 0 && (
                      <button
                        onClick={() => payOnline(k.providerId, k.balance)}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold"
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Pay ₹{k.balance} Online
                      </button>
                    )}
                  </div>
                </div>
                <div className="divide-y text-xs">
                  {k.entries.slice(0, 10).map((e) => (
                    <div key={e.id} className="py-2 flex justify-between">
                      <span>{e.entryDate} · {e.description}</span>
                      <span className={e.amount > 0 ? "text-gray-800 font-semibold" : "text-brand-700 font-bold"}>
                        {e.amount > 0 ? `+₹${e.amount}` : `-₹${Math.abs(e.amount)}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}

          {bill && (
            <div className="bg-white rounded-2xl border-2 border-brand-500 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-extrabold text-brand-700">GavranSetu Monthly Statement — {bill.month}</h3>
                  <p className="text-xs text-gray-600">Provider: {bill.providerName} · Customer: {bill.customerName} (+91 {bill.customerPhone})</p>
                </div>
                <button onClick={() => window.print()} className="no-print px-3 py-1.5 rounded-xl bg-brand-500 text-white text-xs font-semibold">
                  Print / Save PDF
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-gray-50 rounded-xl">Opening: <strong>₹{bill.openingBalance}</strong></div>
                <div className="p-3 bg-gray-50 rounded-xl">Charges: <strong>₹{bill.charges}</strong></div>
                <div className="p-3 bg-green-50 rounded-xl">Paid: <strong>₹{bill.payments}</strong></div>
                <div className="p-3 bg-amber-50 rounded-xl">Closing Due: <strong>₹{bill.closingBalance}</strong></div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* WHATSAPP BOT SIMULATOR */}
      {tab === "WHATSAPP" && (
        <div className="bg-white rounded-2xl border p-5 space-y-4 max-w-xl">
          <div className="flex items-center gap-2 font-bold text-brand-700">
            <MessageCircle className="w-5 h-5" /> GavranSetu WhatsApp Bot (Live Simulator)
          </div>
          <p className="text-xs text-gray-500">
            Test the official WhatsApp bot commands: send <strong>menu</strong>, <strong>1</strong> (pause tomorrow), <strong>2</strong> (bill/dues), or <strong>3</strong> (today&apos;s deliveries).
          </p>
          <div className="flex flex-wrap gap-2">
            {["menu", "1", "2", "3"].map((c) => (
              <button key={c} onClick={() => sendWa(c)} className="px-3 py-1 rounded-lg bg-green-50 border border-green-200 text-xs font-semibold text-brand-700">
                Send &ldquo;{c}&rdquo;
              </button>
            ))}
          </div>
          <div className="bg-[#efeae2] rounded-xl p-4 space-y-2 min-h-[180px] max-h-72 overflow-y-auto">
            {waLog.map((m, i) => (
              <div key={i} className={`flex ${m.from === "you" ? "justify-end" : "justify-start"}`}>
                <pre className={`whitespace-pre-wrap font-sans text-xs px-3 py-2 rounded-xl max-w-[85%] ${m.from === "you" ? "bg-[#d9fdd3]" : "bg-white"}`}>
                  {m.text}
                </pre>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (waMsg.trim()) sendWa(waMsg.trim());
              setWaMsg("");
            }}
            className="flex gap-2"
          >
            <input value={waMsg} onChange={(e) => setWaMsg(e.target.value)} className="flex-1 border rounded-xl px-3 py-2 text-sm" placeholder="Type 1, 2, 3 or menu..." />
            <button className="px-4 py-2 rounded-xl bg-brand-500 text-white text-sm font-semibold">Send</button>
          </form>
        </div>
      )}

      {/* BECOME A PROVIDER */}
      {tab === "PROVIDER" && (
        <form onSubmit={becomeProvider} className="bg-white rounded-2xl border p-6 space-y-4 max-w-lg">
          <div className="flex items-center gap-2 font-bold text-lg text-brand-700">
            <Store className="w-5 h-5" /> Register Your Dairy / Farm on GavranSetu
          </div>
          <input required value={farmName} onChange={(e) => setFarmName(e.target.value)} placeholder="Farm / Dairy Name" className="w-full border rounded-xl px-3 py-2 text-sm" />
          <input required value={farmAddress} onChange={(e) => setFarmAddress(e.target.value)} placeholder="Address" className="w-full border rounded-xl px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input value={farmCity} onChange={(e) => setFarmCity(e.target.value)} placeholder="City" className="border rounded-xl px-3 py-2 text-sm" />
            <input type="number" value={farmRadius} onChange={(e) => setFarmRadius(e.target.value)} placeholder="Delivery Radius (km)" className="border rounded-xl px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input value={farmLat} onChange={(e) => setFarmLat(e.target.value)} placeholder="Latitude" className="border rounded-xl px-3 py-2 text-sm" />
            <input value={farmLng} onChange={(e) => setFarmLng(e.target.value)} placeholder="Longitude" className="border rounded-xl px-3 py-2 text-sm" />
          </div>
          <button className="w-full py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm">
            Create Provider Account
          </button>
        </form>
      )}

      {/* Pause Modal */}
      {pauseSubId && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={pausePlan} className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-xl">
            <h3 className="font-bold text-lg">Pause / Vacation Mode</h3>
            <div>
              <label className="text-xs font-semibold text-gray-600">From Date</label>
              <input type="date" required value={pauseFrom} onChange={(e) => setPauseFrom(e.target.value)} className="w-full mt-1 border rounded-xl px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">To Date</label>
              <input type="date" required value={pauseTo} onChange={(e) => setPauseTo(e.target.value)} className="w-full mt-1 border rounded-xl px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">Reason</label>
              <input value={pauseReason} onChange={(e) => setPauseReason(e.target.value)} className="w-full mt-1 border rounded-xl px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPauseSubId(null)} className="px-3 py-1.5 rounded-xl border text-xs">Cancel</button>
              <button className="px-4 py-1.5 rounded-xl bg-brand-500 text-white text-xs font-semibold">Confirm Pause</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
