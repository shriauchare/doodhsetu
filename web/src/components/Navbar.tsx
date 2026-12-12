"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { mediaUrl } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { Language } from "@/lib/types";
import { LogOut, Store, ShieldCheck, User as UserIcon } from "lucide-react";

export function Navbar() {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();

  const linkCls = (href: string) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition ${
      pathname === href ? "bg-brand-500 text-white" : "text-gray-700 hover:bg-brand-50"
    }`;

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-green-100">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5">
          <img src="/logo.jpg" alt="GavranSetu" className="w-10 h-10 rounded-xl object-cover border border-green-100" />
          <div>
            <div className="font-bold text-lg leading-tight text-brand-700">{t("brand")}</div>
            <div className="text-[11px] text-gray-500 hidden sm:block">Pune Farm-to-Home GPS Market</div>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          <Link href="/" className={linkCls("/")}>
            Explore
          </Link>
          {user && (
            <Link href="/customer" className={`${linkCls("/customer")} flex items-center gap-1`}>
              <UserIcon className="w-4 h-4" />
              <span className="hidden md:inline">{t("customerPanel")}</span>
            </Link>
          )}
          {user?.role === "PROVIDER" && (
            <Link href="/provider" className={`${linkCls("/provider")} flex items-center gap-1`}>
              <Store className="w-4 h-4" />
              <span className="hidden md:inline">{t("providerPanel")}</span>
            </Link>
          )}
          {user?.role === "ADMIN" && (
            <Link href="/admin" className={`${linkCls("/admin")} flex items-center gap-1`}>
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden md:inline">{t("adminPanel")}</span>
            </Link>
          )}

          <select
            aria-label="Language"
            value={lang}
            onChange={(e) => setLang(e.target.value as Language)}
            className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-gray-50 font-medium"
          >
            <option value="EN">EN</option>
            <option value="HI">हिंदी</option>
            <option value="MR">मराठी</option>
          </select>

          {user ? (
            <div className="flex items-center gap-2">
              {user.photoUrl && (
                <img
                  src={mediaUrl(user.photoUrl)}
                  alt={user.name || user.phone}
                  className="w-8 h-8 rounded-full object-cover border border-green-200"
                />
              )}
              <button
                onClick={() => {
                  logout();
                  router.push("/");
                }}
                className="flex items-center gap-1 text-sm px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-red-50 hover:text-red-700"
                title={`${user.name || user.phone} (${user.role})`}
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">{t("logout")}</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="px-4 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold"
            >
              {t("login")}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
