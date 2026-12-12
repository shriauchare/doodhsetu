"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, mediaUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { PromoCarousel } from "@/components/PromoCarousel";
import { CATEGORIES, CATEGORY_ICON, ProductCategory, ProviderSummary } from "@/lib/types";
import { MapPin, Search, Star, CheckCircle2, Navigation, Sparkles, Calendar, CreditCard, MessageCircle, PauseCircle } from "lucide-react";

const PUNE_DEFAULT = { lat: 18.5204, lng: 73.8567, label: "Pune (Default)" };

export default function HomePage() {
  const { t } = useI18n();
  const { user } = useAuth();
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
      {/* Promotional Banner Carousel */}
      <PromoCarousel />

      {/* 1-Tap Quick Actions for logged-in customers */}
      {user && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <Link href="/customer" className="bg-white border border-green-100 rounded-2xl p-3 flex items-center gap-2.5 hover:bg-green-50 transition">
            <PauseCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="text-xs font-bold text-gray-900">Pause Tomorrow</div>
              <div className="text-[11px] text-gray-500">Vacation mode</div>
            </div>
          </Link>
          <Link href="/customer" className="bg-white border border-green-100 rounded-2xl p-3 flex items-center gap-2.5 hover:bg-green-50 transition">
            <Calendar className="w-5 h-5 text-brand-500 shrink-0" />
            <div>
              <div className="text-xs font-bold text-gray-900">Milk Calendar</div>
              <div className="text-[11px] text-gray-500">Monthly deliveries</div>
            </div>
          </Link>
          <Link href="/customer" className="bg-white border border-green-100 rounded-2xl p-3 flex items-center gap-2.5 hover:bg-green-50 transition">
            <CreditCard className="w-5 h-5 text-skybrand shrink-0" />
            <div>
              <div className="text-xs font-bold text-gray-900">Khata & Pay</div>
              <div className="text-[11px] text-gray-500">Bills & UPI pay</div>
            </div>
          </Link>
          <Link href="/customer" className="bg-white border border-green-100 rounded-2xl p-3 flex items-center gap-2.5 hover:bg-green-50 transition">
            <MessageCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <div className="text-xs font-bold text-gray-900">WhatsApp Bot</div>
              <div className="text-[11px] text-gray-500">1-tap reminders</div>
            </div>
          </Link>
        </section>
      )}

      {/* GPS Search Bar */}
      <section className="rounded-2xl bg-white border border-green-100 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-700 bg-green-50 px-3 py-1.5 rounded-full w-fit">
            <MapPin className="w-3.5 h-3.5" /> {coords.label} · within {radiusKm} km
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={useGps}
              className="inline-flex items-center gap-1.5 bg-brand-500 text-white font-semibold px-3.5 py-2 rounded-xl hover:bg-brand-600 text-xs"
            >
              <Navigation className="w-3.5 h-3.5" /> {t("findNearMe")}
            </button>
            <button
              onClick={() => setCoords(PUNE_DEFAULT)}
              className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-3 py-2 rounded-xl text-xs"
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
          className="mt-4 flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-gray-900 bg-gray-50 border border-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm"
            />
          </div>
          <select
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="px-3 py-2.5 rounded-xl text-gray-800 bg-gray-50 border border-gray-200 text-sm font-medium"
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

      {/* Visual Icon Category Tiles */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        <button
          onClick={() => setCategory("")}
          className={`flex flex-col items-center justify-center min-w-[76px] px-3 py-2.5 rounded-2xl text-xs font-bold border transition ${
            category === "" ? "bg-brand-500 text-white border-brand-500 shadow-sm" : "bg-white text-gray-700 border-green-100 hover:bg-green-50"
          }`}
        >
          <span className="text-xl mb-0.5">🌿</span>
          {t("all")}
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`flex flex-col items-center justify-center min-w-[78px] px-3 py-2.5 rounded-2xl text-[11px] font-bold border transition ${
              category === c ? "bg-brand-500 text-white border-brand-500 shadow-sm" : "bg-white text-gray-700 border-green-100 hover:bg-green-50"
            }`}
          >
            <span className="text-xl mb-0.5">{CATEGORY_ICON[c]}</span>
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
