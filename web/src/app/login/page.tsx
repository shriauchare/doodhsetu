"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { AuthResponse } from "@/lib/types";
import { Smartphone, KeyRound, Sparkles } from "lucide-react";

const DEMO_USERS = [
  { label: "Customer (Aarav)", phone: "9822000010", role: "CUSTOMER" },
  { label: "Provider (Sahyadri Gir Gaushala)", phone: "9822000001", role: "PROVIDER" },
  { label: "Provider (Deshmukh Country Farm)", phone: "9822000003", role: "PROVIDER" },
  { label: "Admin (Platform Owner)", phone: "9000000001", role: "ADMIN" },
];

export default function LoginPage() {
  const router = useRouter();
  const { saveAuth } = useAuth();
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [step, setStep] = useState<"PHONE" | "OTP">("PHONE");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const redirectFor = (res: AuthResponse) => {
    if (res.user.role === "ADMIN") router.push("/admin");
    else if (res.user.role === "PROVIDER") router.push("/provider");
    else router.push("/customer");
  };

  const requestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api<{ message: string; devOtp?: string }>("/api/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      setDevOtp(res.devOtp ?? null);
      if (res.devOtp) setOtp(res.devOtp);
      setStep("OTP");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api<AuthResponse>("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone, otp, name: name || undefined }),
      });
      saveAuth(res);
      redirectFor(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const quickDemoLogin = async (demoPhone: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await api<AuthResponse>("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone: demoPhone, otp: "123456" }),
      });
      saveAuth(res);
      redirectFor(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-6 space-y-6">
      <div className="bg-white rounded-2xl border border-green-100 shadow-sm p-6 space-y-5">
        <div className="text-center space-y-2">
          <img src="/logo.jpg" alt="DoodhSetu" className="w-16 h-16 mx-auto rounded-2xl border border-green-100" />
          <h1 className="text-2xl font-bold text-gray-900">Mobile Number Login</h1>
          <p className="text-sm text-gray-500">Login with OTP as a Customer, Milk Provider, or Admin</p>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}

        {step === "PHONE" ? (
          <form onSubmit={requestOtp} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-600">10-digit Indian Mobile Number</label>
              <div className="relative mt-1">
                <Smartphone className="w-4 h-4 text-gray-400 absolute left-3 top-3.5" />
                <input
                  required
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="9822000010"
                  className="w-full pl-9 pr-3 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>
            </div>
            <button
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm disabled:opacity-60"
            >
              {loading ? "Sending OTP..." : "Send OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="space-y-4">
            {devOtp && (
              <div className="p-2.5 rounded-xl bg-green-50 border border-green-200 text-xs text-brand-700">
                Dev Mode OTP: <strong>{devOtp}</strong> (or <strong>123456</strong>)
              </div>
            )}
            <div>
              <label className="text-xs font-semibold text-gray-600">Enter 6-digit OTP for +91 {phone}</label>
              <div className="relative mt-1">
                <KeyRound className="w-4 h-4 text-gray-400 absolute left-3 top-3.5" />
                <input
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  className="w-full pl-9 pr-3 py-2.5 border rounded-xl text-sm tracking-widest font-semibold"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">Your Name (optional for new users)</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rajesh Sharma"
                className="w-full mt-1 px-3 py-2.5 border rounded-xl text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep("PHONE")}
                className="px-4 py-2.5 rounded-xl border text-sm font-medium"
              >
                Back
              </button>
              <button
                disabled={loading}
                className="flex-1 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm"
              >
                {loading ? "Verifying..." : "Verify & Login"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 1-Click Demo Login */}
      <div className="bg-white rounded-2xl border border-blue-100 p-5 space-y-3">
        <div className="flex items-center gap-1.5 text-sm font-bold text-gray-800">
          <Sparkles className="w-4 h-4 text-skybrand" /> Quick Demo Accounts (Dev OTP: 123456)
        </div>
        <div className="grid grid-cols-1 gap-2">
          {DEMO_USERS.map((d) => (
            <button
              key={d.phone}
              disabled={loading}
              onClick={() => quickDemoLogin(d.phone)}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-gray-200 hover:border-brand-500 hover:bg-green-50 text-left text-xs transition"
            >
              <span className="font-semibold text-gray-800">{d.label}</span>
              <span className="text-gray-500 font-mono">{d.phone}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
