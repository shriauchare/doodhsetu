"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, mediaUrl } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { CATEGORIES, ProductCategory, ProviderSummary } from "@/lib/types";
import { MapPin, Search, Star, CheckCircle2, Navigation, Sparkles } from "lucide-react";

const PUNE_DEFAULT = { lat: 18.5204, lng: 73.8567, label: "Pune (Default)" };

export default function HomePage() {
  const { t } = useI18n();
  const [coords, setCoords] = useState(PUNE_DEFAULT);
  const [radiusKm, setRadiusKm] = useState(25);
  const [category, setCategory] = useState<ProductCategory | "">("");
  const [q, setQ] = useState("");
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProviders = async (lat = coords.lat, lng = coords.lng, rad = radiusKm, cat = category, query = q) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ lat: String(lat), lng: String(lng), radiusKm: String(rad) });
      if (cat) params.set("category", cat);
      if (query.trim()) params.set("q", query.trim());
      const data = await api<ProviderSummary[]>(`/api/public/providers/nearby?${params.toString()}`);
      setProviders(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not load providers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProviders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coords.lat, coords.lng, radiusKm, category]);

  const useGps = () => {
    if (!navigator.geolocation) {
      setError("GPS not supported in this browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          label: `GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
        });
      },
      () => setError("Location permission denied. Using Pune default coordinates.")
    );
  };

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="rounded-2xl bg-gradient-to-br from-brand-500 via-brand-600 to-brand-700 text-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 px-3 py-1 rounded-full">
              <MapPin className="w-3.5 h-3.5" /> {coords.label} · within {radiusKm} km
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{t("brand")} — {t("tagline")}</h1>
            <p className="text-green-100 text-sm sm:text-base">
              Daily, weekly, monthly & yearly plans or next-day orders. Digital Khata, UPI/Cash & WhatsApp reminders.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={useGps}
              className="inline-flex items-center gap-2 bg-white text-brand-700 font-semibold px-4 py-2.5 rounded-xl hover:bg-green-50 shadow-sm text-sm"
            >
              <Navigation className="w-4 h-4" /> {t("findNearMe")}
            </button>
            <button
              onClick={() => setCoords(PUNE_DEFAULT)}
              className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white font-medium px-3.5 py-2.5 rounded-xl text-sm"
            >
              Pune Demo Area
            </button>
          </div>
        </div>

        {/* Search & Radius */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchProviders();
          }}
          className="mt-5 flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-green-300 text-sm"
            />
          </div>
          <select
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="px-3 py-2.5 rounded-xl text-gray-800 bg-white text-sm font-medium"
          >
            <option value={5}>Within 5 km</option>
            <option value={10}>Within 10 km</option>
            <option value={25}>Within 25 km</option>
            <option value={50}>Within 50 km</option>
          </select>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-skybrand hover:bg-blue-600 text-white font-semibold text-sm"
          >
            Search
          </button>
        </form>
      </section>

      {/* Category pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setCategory("")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border ${
            category === "" ? "bg-brand-500 text-white border-brand-500" : "bg-white text-gray-700 border-gray-200 hover:bg-green-50"
          }`}
        >
          {t("all")}
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border ${
              category === c ? "bg-brand-500 text-white border-brand-500" : "bg-white text-gray-700 border-gray-200 hover:bg-green-50"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Results */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">{t("nearbyProviders")} ({providers.length})</h2>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 rounded-2xl bg-white border border-gray-100 animate-pulse" />
          ))}
        </div>
      ) : providers.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-gray-100 space-y-2">
          <p className="font-semibold text-gray-700">No providers found within {radiusKm} km.</p>
          <p className="text-sm text-gray-500">Try increasing the radius or click &ldquo;Pune Demo Area&rdquo; above to explore seeded farms.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {providers.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-green-100 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col justify-between"
            >
              <div>
                {p.photoUrl && (
                  <img
                    src={mediaUrl(p.photoUrl)}
                    alt={p.farmName}
                    className="w-full h-40 object-cover bg-green-50"
                  />
                )}
                <div className="p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="font-bold text-lg text-gray-900">{p.farmName}</h3>
                      {p.verified && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold bg-green-100 text-brand-700 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" /> {t("verified")}
                        </span>
                      )}
                      {p.featured && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                          <Sparkles className="w-3 h-3" /> Featured
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-brand-500" />
                      {p.address || p.city} · <strong>{p.distanceKm} km</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-1 bg-amber-50 text-amber-700 px-2 py-1 rounded-lg text-xs font-bold shrink-0">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {p.ratingAvg > 0 ? p.ratingAvg.toFixed(1) : "New"}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      p.deliversToYou ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {p.deliversToYou ? t("delivers") : `${t("outsideRadius")} (${p.deliveryRadiusKm} km)`}
                  </span>
                  {p.startingPrice != null && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                      {t("startingAt")} ₹{p.startingPrice}
                    </span>
                  )}
                </div>

                {p.animals.length > 0 && (
                  <div className="text-xs text-gray-600 bg-green-50/60 rounded-xl p-2.5">
                    <span className="font-semibold text-brand-700">Animals: </span>
                    {p.animals.join(" · ")}
                  </div>
                )}

                <div className="flex flex-wrap gap-1">
                  {p.categories.map((c) => (
                    <span key={c} className="text-[10px] font-semibold uppercase tracking-wide bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md">
                      {c}
                    </span>
                  ))}
                </div>
                </div>
              </div>

              <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
                <a
                  href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-skybrand hover:underline font-medium"
                >
                  Open in Maps
                </a>
                <Link
                  href={`/providers/${p.id}?lat=${coords.lat}&lng=${coords.lng}`}
                  className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold"
                >
                  {t("viewFarm")}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
