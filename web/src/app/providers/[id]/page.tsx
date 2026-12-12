"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { api, mediaUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PaymentMode, PlanQuote, PlanType, ProductDto, ProviderDetail, Slot, UNIT_LABEL } from "@/lib/types";
import { MapPin, CheckCircle2, Star, Clock, Phone, Calendar, ShoppingBag } from "lucide-react";

function tomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export default function ProviderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();

  const [provider, setProvider] = useState<ProviderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Modal state
  const [selected, setSelected] = useState<ProductDto | null>(null);
  const [mode, setMode] = useState<"PLAN" | "ORDER">("PLAN");
  const [quotes, setQuotes] = useState<PlanQuote[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [planType, setPlanType] = useState<PlanType>("MONTHLY");
  const [slot, setSlot] = useState<Slot>("MORNING");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("ONLINE");
  const [date, setDate] = useState(tomorrowIso());
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (sp.get("lat")) q.set("lat", sp.get("lat")!);
      if (sp.get("lng")) q.set("lng", sp.get("lng")!);
      const data = await api<ProviderDetail>(`/api/public/providers/${id}?${q.toString()}`);
      setProvider(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not load provider");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (user?.address && !address) setAddress(user.address);
  }, [user, address]);

  const openModal = async (p: ProductDto, m: "PLAN" | "ORDER") => {
    if (!user) {
      router.push("/login");
      return;
    }
    setSelected(p);
    setMode(m);
    setQuantity(1);
    setDate(tomorrowIso());
    setNote("");
    setError("");
    if (m === "PLAN") {
      const q = await api<PlanQuote[]>(`/api/public/products/${p.id}/quotes?quantity=1`);
      setQuotes(q);
    }
  };

  const updateQty = async (qty: number) => {
    setQuantity(qty);
    if (selected && mode === "PLAN" && qty > 0) {
      const q = await api<PlanQuote[]>(`/api/public/products/${selected.id}/quotes?quantity=${qty}`);
      setQuotes(q);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    setError("");
    try {
      if (mode === "PLAN") {
        await api("/api/customer/subscriptions", {
          method: "POST",
          body: JSON.stringify({
            productId: selected.id,
            quantity,
            slot,
            planType,
            startDate: date,
            paymentMode,
            deliveryAddress: address,
            note,
          }),
        });
        setNotice(`Plan request submitted for ${selected.name}! Provider will confirm availability shortly.`);
      } else {
        await api("/api/customer/orders", {
          method: "POST",
          body: JSON.stringify({
            productId: selected.id,
            quantity,
            deliveryDate: date,
            slot,
            paymentMode,
            deliveryAddress: address,
            note,
          }),
        });
        setNotice(`Order request sent for ${date}! Provider must confirm availability.`);
      }
      setSelected(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not submit request");
    } finally {
      setSubmitting(false);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(`/api/customer/providers/${id}/review`, {
        method: "POST",
        body: JSON.stringify({ rating, comment }),
      });
      setComment("");
      setNotice("Thank you for your review!");
      load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not submit review");
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading farm details...</div>;
  if (!provider) return <div className="p-8 text-center text-red-600">{error || "Provider not found"}</div>;

  return (
    <div className="space-y-6">
      {notice && <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 text-brand-700 text-sm font-medium">{notice}</div>}
      {error && <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      {/* Farm Header */}
      <section className="bg-white rounded-2xl border border-green-100 p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            {provider.photoUrl && (
              <img
                src={mediaUrl(provider.photoUrl)}
                alt={provider.farmName}
                className="w-28 h-28 rounded-2xl object-cover border border-green-100 shrink-0"
              />
            )}
            <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">{provider.farmName}</h1>
              {provider.verified && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold bg-green-100 text-brand-700 px-2.5 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified Farm
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600">{provider.description}</p>
            <div className="flex flex-wrap gap-4 text-xs text-gray-600 pt-1">
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-brand-500" /> {provider.address}, {provider.city} {provider.distanceKm != null && `(${provider.distanceKm} km)`}</span>
              <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-brand-500" /> +91 {provider.phone}</span>
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-brand-500" /> Order cutoff: {provider.orderCutoffTime || "20:00"}</span>
              {provider.fssaiNumber && <span>FSSAI: <strong>{provider.fssaiNumber}</strong></span>}
            </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 px-3 py-1.5 rounded-xl font-bold text-sm">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {provider.ratingAvg.toFixed(1)} ({provider.ratingCount})
              </div>
              <div className="text-[11px] text-gray-500 mt-1">Delivers within {provider.deliveryRadiusKm} km</div>
            </div>
          </div>
        </div>

        {/* Animals */}
        {provider.animals.length > 0 && (
          <div className="pt-3 border-t border-gray-100">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Animals at this Farm</h2>
            <div className="flex flex-wrap gap-2">
              {provider.animals.map((a) => (
                <div key={a.id} className="bg-green-50 border border-green-100 rounded-xl px-3 py-2 text-xs">
                  <div className="font-bold text-brand-700">{a.count} × {a.breed ? `${a.breed} ` : ""}{a.type}</div>
                  {a.notes && <div className="text-gray-600">{a.notes}</div>}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Products */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-gray-900">Fresh Products & Plans</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {provider.products.filter((p) => p.active).map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-green-100 p-5 flex flex-col justify-between gap-4 shadow-sm">
              <div className="space-y-2.5">
                <div className="flex items-start gap-3.5">
                  {p.photoUrl && (
                    <img
                      src={mediaUrl(p.photoUrl)}
                      alt={p.name}
                      className="w-24 h-24 rounded-xl object-cover border border-green-100 shrink-0 bg-green-50"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{p.category}</span>
                        {p.animalSource && (
                          <span className="ml-1.5 text-[10px] font-bold uppercase bg-green-50 text-brand-700 px-2 py-0.5 rounded">{p.animalSource}</span>
                        )}
                        <h3 className="text-lg font-bold text-gray-900 mt-1">{p.name}</h3>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xl font-extrabold text-brand-700">₹{p.pricePerUnit}</div>
                        <div className="text-xs text-gray-500">per {UNIT_LABEL[p.unit]}</div>
                      </div>
                    </div>
                    {p.qualityInfo && <p className="text-xs text-emerald-700 font-medium mt-1">{p.qualityInfo}</p>}
                    {p.description && <p className="text-xs text-gray-500 mt-0.5">{p.description}</p>}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 text-[11px]">
                  <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md font-semibold">
                    Tomorrow Stock: {p.availableTomorrow} / {p.dailyCapacity} {UNIT_LABEL[p.unit]}
                  </span>
                  {p.monthlyDiscountPct > 0 && (
                    <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded-md font-semibold">
                      Monthly -{p.monthlyDiscountPct}%
                    </span>
                  )}
                  {p.yearlyDiscountPct > 0 && (
                    <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md font-semibold">
                      Yearly -{p.yearlyDiscountPct}%
                    </span>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-gray-100">
                {p.subscriptionAllowed && (
                  <button
                    onClick={() => openModal(p, "PLAN")}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold"
                  >
                    <Calendar className="w-3.5 h-3.5" /> Choose Plan
                  </button>
                )}
                <button
                  onClick={() => openModal(p, "ORDER")}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-brand-500 text-brand-700 hover:bg-green-50 text-xs font-semibold"
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> Order 1 Day Before
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews */}
      <section className="bg-white rounded-2xl border border-green-100 p-6 space-y-4">
        <h2 className="text-lg font-bold">Customer Reviews ({provider.reviews.length})</h2>
        <div className="space-y-3">
          {provider.reviews.map((r) => (
            <div key={r.id} className="border-b border-gray-100 pb-3 last:border-0">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-gray-800">{r.customerName || "Customer"}</span>
                <span className="text-amber-600 font-bold">{"★".repeat(r.rating)}</span>
              </div>
              {r.comment && <p className="text-sm text-gray-600 mt-1">{r.comment}</p>}
            </div>
          ))}
        </div>
        {user && (
          <form onSubmit={submitReview} className="pt-3 border-t flex flex-col sm:flex-row gap-2">
            <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="border rounded-xl px-3 py-2 text-sm">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
            </select>
            <input
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write your experience with milk quality & delivery..."
              className="flex-1 border rounded-xl px-3 py-2 text-sm"
            />
            <button className="px-4 py-2 rounded-xl bg-brand-500 text-white text-sm font-semibold">Post Review</button>
          </form>
        )}
      </section>

      {/* Subscribe / Order Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={submit} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {mode === "PLAN" ? "Start Subscription Plan" : "Next-Day Order Request"} — {selected.name}
              </h3>
              <button type="button" onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-700 text-xl">&times;</button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600">Quantity ({UNIT_LABEL[selected.unit]})</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={quantity}
                  onChange={(e) => updateQty(Number(e.target.value))}
                  className="w-full mt-1 border rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600">{mode === "PLAN" ? "Start Date" : "Delivery Date"}</label>
                <input
                  type="date"
                  min={tomorrowIso()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full mt-1 border rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>

            {mode === "PLAN" && quotes.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-600">Select Plan</label>
                <div className="grid grid-cols-2 gap-2">
                  {quotes.map((q) => (
                    <button
                      type="button"
                      key={q.planType}
                      onClick={() => setPlanType(q.planType)}
                      className={`p-2.5 rounded-xl border text-left text-xs ${
                        planType === q.planType ? "border-brand-500 bg-green-50 ring-1 ring-brand-500" : "border-gray-200"
                      }`}
                    >
                      <div className="font-bold text-gray-900 flex justify-between">
                        <span>{q.planType.replace("_", " ")}</span>
                        {q.discountPct > 0 && <span className="text-brand-700">-{q.discountPct}%</span>}
                      </div>
                      <div className="text-gray-600">₹{q.dailyAmount}/day · {q.days}d</div>
                      <div className="font-bold text-brand-700 mt-0.5">Total ₹{q.totalAmount}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600">Delivery Slot</label>
                <select value={slot} onChange={(e) => setSlot(e.target.value as Slot)} className="w-full mt-1 border rounded-xl px-3 py-2 text-sm">
                  {provider.morningDelivery && <option value="MORNING">Morning</option>}
                  {provider.eveningDelivery && <option value="EVENING">Evening</option>}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600">Payment Mode</label>
                <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as PaymentMode)} className="w-full mt-1 border rounded-xl px-3 py-2 text-sm">
                  <option value="ONLINE">Online (UPI / Card)</option>
                  <option value="CASH">Cash (Monthly Khata)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-600">Delivery Address</label>
              <input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Flat / House no, Society, Landmark"
                className="w-full mt-1 border rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-600">Note for Provider (optional)</label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Ring bell once / leave at gate"
                className="w-full mt-1 border rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 rounded-xl border text-sm">Cancel</button>
              <button disabled={submitting} className="px-5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold">
                {submitting ? "Submitting..." : "Send Request"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
