"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, mediaUrl, uploadImage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { AdminSummary, PromoBanner } from "@/lib/types";
import { Bell, CheckCircle2, Play, Sparkles, Trash2 } from "lucide-react";

interface AdminProviderRow {
  id: number;
  farmName: string;
  owner: string;
  phone: string;
  city: string;
  fssaiNumber: string;
  verified: boolean;
  featured: boolean;
  active: boolean;
  ratingAvg: number;
}

interface NotifLog {
  id: number;
  channel: string;
  phone: string;
  template: string;
  message: string;
  success: boolean;
  createdAt: string;
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [providers, setProviders] = useState<AdminProviderRow[]>([]);
  const [logs, setLogs] = useState<NotifLog[]>([]);
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [bTitle, setBTitle] = useState("");
  const [bSub, setBSub] = useState("");
  const [bBadge, setBBadge] = useState("SPECIAL OFFER");
  const [bCta, setBCta] = useState("Explore Now");
  const [bColor, setBColor] = useState("#2E7D32");
  const [bImg, setBImg] = useState("");
  const [msg, setMsg] = useState("");

  const load = async () => {
    const [s, p, l, b] = await Promise.all([
      api<AdminSummary>("/api/admin/summary"),
      api<AdminProviderRow[]>("/api/admin/providers"),
      api<NotifLog[]>("/api/admin/notifications"),
      api<PromoBanner[]>("/api/admin/banners"),
    ]);
    setSummary(s);
    setProviders(p);
    setLogs(l);
    setBanners(b);
  };

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "ADMIN")) router.push("/login");
    if (user?.role === "ADMIN") load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const toggle = async (id: number, field: "verified" | "featured" | "active", val: boolean) => {
    await api(`/api/admin/providers/${id}`, { method: "PATCH", body: JSON.stringify({ [field]: val }) });
    load();
  };

  const runJob = async (path: string, label: string) => {
    const res = await api<Record<string, unknown>>(path, { method: "POST" });
    setMsg(`${label}: ${JSON.stringify(res)}`);
    load();
  };

  const addBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/api/admin/banners", {
      method: "POST",
      body: JSON.stringify({
        title: bTitle,
        subtitle: bSub,
        badge: bBadge,
        ctaText: bCta,
        bgColor: bColor,
        imageUrl: bImg || undefined,
        active: true,
      }),
    });
    setBTitle("");
    setBSub("");
    setBImg("");
    setMsg("Promotional banner added!");
    load();
  };

  const toggleBanner = async (id: number, active: boolean) => {
    await api(`/api/admin/banners/${id}`, { method: "PATCH", body: JSON.stringify({ active }) });
    load();
  };

  const deleteBanner = async (id: number) => {
    await api(`/api/admin/banners/${id}`, { method: "DELETE" });
    load();
  };

  if (authLoading || !summary) return <div className="p-8 text-center text-gray-500">Loading admin dashboard...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-gray-900">GavranSetu Admin Panel</h1>
        <div className="flex gap-2">
          <button
            onClick={() => runJob("/api/admin/jobs/generate-deliveries", "Generated deliveries")}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-brand-500 text-white text-xs font-semibold"
          >
            <Play className="w-3.5 h-3.5" /> Generate Today&apos;s Deliveries
          </button>
          <button
            onClick={() => runJob("/api/admin/jobs/send-reminders", "Payment reminders")}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500 text-white text-xs font-semibold"
          >
            <Bell className="w-3.5 h-3.5" /> Send All Payment Reminders
          </button>
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-brand-700 text-xs">{msg}</div>}

      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {[
          ["Customers", summary.customers],
          ["Providers", summary.providers],
          ["Pending KYC", summary.pendingVerification],
          ["Active Plans", summary.activeSubscriptions],
          ["Monthly GMV", `₹${summary.collectedThisMonth}`],
          ["Our 2% Revenue", `₹${summary.platformFeesThisMonth}`],
        ].map(([k, v]) => (
          <div key={String(k)} className="bg-white rounded-2xl border p-4">
            <div className="text-xs text-gray-500">{k}</div>
            <div className="text-xl font-extrabold text-gray-900 mt-1">{v}</div>
          </div>
        ))}
      </div>

      <section className="bg-white rounded-2xl border p-5 space-y-3">
        <h2 className="font-bold text-lg">Registered Milk & Farm Providers</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-gray-500">
                <th className="py-2">Farm</th>
                <th>Owner / Phone</th>
                <th>City</th>
                <th>FSSAI</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {providers.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 font-bold">{p.farmName}</td>
                  <td>{p.owner} ({p.phone})</td>
                  <td>{p.city}</td>
                  <td className="font-mono">{p.fssaiNumber || "—"}</td>
                  <td className="flex gap-2 py-2">
                    <button
                      onClick={() => toggle(p.id, "verified", !p.verified)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                        p.verified ? "bg-green-100 text-brand-700" : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> {p.verified ? "Verified" : "Verify"}
                    </button>
                    <button
                      onClick={() => toggle(p.id, "featured", !p.featured)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                        p.featured ? "bg-amber-100 text-amber-800" : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" /> {p.featured ? "Featured" : "Feature"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white rounded-2xl border p-5 space-y-4">
        <h2 className="font-bold text-lg">Promotional Banners ({banners.length})</h2>
        <form onSubmit={addBanner} className="grid grid-cols-1 md:grid-cols-6 gap-2.5 bg-green-50/50 p-3.5 rounded-xl border border-green-100">
          <input required value={bTitle} onChange={(e) => setBTitle(e.target.value)} placeholder="Banner Title" className="md:col-span-2 border rounded-xl px-3 py-2 text-xs bg-white" />
          <input value={bSub} onChange={(e) => setBSub(e.target.value)} placeholder="Subtitle / offer details" className="md:col-span-2 border rounded-xl px-3 py-2 text-xs bg-white" />
          <input value={bBadge} onChange={(e) => setBBadge(e.target.value)} placeholder="Badge" className="border rounded-xl px-3 py-2 text-xs bg-white" />
          <div className="flex gap-2">
            <select value={bColor} onChange={(e) => setBColor(e.target.value)} className="border rounded-xl px-2 py-2 text-xs bg-white">
              <option value="#2E7D32">Green</option>
              <option value="#1E88E5">Blue</option>
              <option value="#B45309">Gold</option>
              <option value="#7C3AED">Purple</option>
            </select>
            <label className="cursor-pointer px-2.5 py-2 rounded-xl border bg-white text-xs font-semibold">
              {bImg ? "Img ✓" : "Img"}
              <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setBImg(await uploadImage(f)); }} />
            </label>
          </div>
          <button className="md:col-span-6 py-2 rounded-xl bg-brand-500 text-white text-xs font-semibold">Add Promotional Banner</button>
        </form>
        <div className="space-y-2">
          {banners.map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border text-xs">
              <div className="flex items-center gap-3">
                {b.imageUrl && <img src={mediaUrl(b.imageUrl)} alt={b.title} className="w-10 h-10 rounded-lg object-cover" />}
                <div>
                  <div className="font-bold">{b.title} <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100">{b.badge}</span></div>
                  <div className="text-gray-500">{b.subtitle}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleBanner(b.id, !b.active)} className={`px-2.5 py-1 rounded-lg font-semibold ${b.active ? "bg-green-100 text-brand-700" : "bg-gray-100 text-gray-500"}`}>
                  {b.active ? "Active" : "Hidden"}
                </button>
                <button onClick={() => deleteBanner(b.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-2xl border p-5 space-y-3">
        <h2 className="font-bold text-lg">Recent SMS & WhatsApp Notifications ({logs.length})</h2>
        <div className="divide-y text-xs max-h-80 overflow-y-auto">
          {logs.map((l) => (
            <div key={l.id} className="py-2 flex justify-between gap-4">
              <div>
                <span className="font-bold text-brand-700">[{l.channel}]</span>{" "}
                <span className="font-mono">+91 {l.phone}</span> · <span className="text-gray-500">{l.template}</span>
                <div className="text-gray-700 mt-0.5">{l.message}</div>
              </div>
              <span className={l.success ? "text-green-600 font-semibold" : "text-red-600"}>{l.success ? "SENT" : "FAIL"}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
