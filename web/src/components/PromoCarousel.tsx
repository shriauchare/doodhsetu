"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, mediaUrl } from "@/lib/api";
import { PromoBanner } from "@/lib/types";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

export function PromoCarousel() {
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    api<PromoBanner[]>("/api/public/banners")
      .then((d) => setBanners(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % banners.length), 5000);
    return () => clearInterval(t);
  }, [banners.length]);

  if (banners.length === 0) return null;
  const b = banners[idx % banners.length];
  const href = b.targetProviderId ? `/providers/${b.targetProviderId}` : "/customer";

  return (
    <div
      className="relative rounded-2xl overflow-hidden text-white shadow-sm transition-colors duration-500"
      style={{ backgroundColor: b.bgColor || "#2E7D32" }}
    >
      <div className="p-5 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-5">
        <div className="space-y-2 max-w-xl">
          {b.badge && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" /> {b.badge}
            </span>
          )}
          <h2 className="text-xl sm:text-2xl font-extrabold leading-tight">{b.title}</h2>
          {b.subtitle && <p className="text-sm text-white/90">{b.subtitle}</p>}
          {b.ctaText && (
            <div className="pt-1">
              <Link
                href={href}
                className="inline-block px-4 py-2 rounded-xl bg-white text-gray-900 font-bold text-xs hover:bg-gray-100 shadow-sm"
              >
                {b.ctaText} →
              </Link>
            </div>
          )}
        </div>

        {b.imageUrl && (
          <img
            src={mediaUrl(b.imageUrl)}
            alt={b.title}
            className="w-36 h-36 sm:w-40 sm:h-40 rounded-2xl object-cover border-2 border-white/30 shadow-md shrink-0"
          />
        )}
      </div>

      {banners.length > 1 && (
        <div className="px-5 pb-3 flex items-center justify-between">
          <div className="flex gap-1.5">
            {banners.map((item, i) => (
              <button
                key={item.id}
                aria-label={`Slide ${i + 1}`}
                onClick={() => setIdx(i)}
                className={`h-2 rounded-full transition-all ${i === idx ? "w-6 bg-white" : "w-2 bg-white/45"}`}
              />
            ))}
          </div>
          <div className="flex gap-1.5">
            <button
              aria-label="Previous"
              onClick={() => setIdx((i) => (i - 1 + banners.length) % banners.length)}
              className="p-1 rounded-lg bg-white/15 hover:bg-white/25"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              aria-label="Next"
              onClick={() => setIdx((i) => (i + 1) % banners.length)}
              className="p-1 rounded-lg bg-white/15 hover:bg-white/25"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
