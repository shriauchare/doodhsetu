import React, { useEffect, useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Location from "expo-location";
import { api, getToken, mediaUrl, setToken } from "./src/api";

type Tab = "EXPLORE" | "ORDERS" | "KHATA" | "PROVIDER" | "ACCOUNT";

interface User {
  id: number;
  phone: string;
  name?: string;
  role: "CUSTOMER" | "PROVIDER" | "ADMIN";
  address?: string;
  photoUrl?: string;
}

interface ProviderSummary {
  id: number;
  farmName: string;
  city?: string;
  address?: string;
  distanceKm: number;
  deliveryRadiusKm: number;
  deliversToYou: boolean;
  ratingAvg: number;
  verified: boolean;
  photoUrl?: string;
  animals: string[];
  startingPrice?: number;
}

interface Product {
  id: number;
  name: string;
  category: string;
  unit: string;
  pricePerUnit: number;
  dailyCapacity: number;
  availableTomorrow: number;
  monthlyDiscountPct: number;
  qualityInfo?: string;
  photoUrl?: string;
}

interface ProviderDetail {
  id: number;
  farmName: string;
  description?: string;
  address?: string;
  phone: string;
  fssaiNumber?: string;
  photoUrl?: string;
  animals: { id: number; type: string; breed?: string; count: number }[];
  products: Product[];
}

interface PromoBanner {
  id: number;
  title: string;
  subtitle?: string;
  badge?: string;
  ctaText?: string;
  targetProviderId?: number | null;
  imageUrl?: string;
  bgColor?: string;
}

const CAT_TILES = [
  { key: "", label: "All", icon: "🌿" },
  { key: "MILK", label: "Milk", icon: "🥛" },
  { key: "GHEE", label: "Ghee", icon: "🫕" },
  { key: "PANEER", label: "Paneer", icon: "🧀" },
  { key: "CURD", label: "Curd", icon: "🥣" },
  { key: "EGGS", label: "Eggs", icon: "🥚" },
  { key: "CHICKEN", label: "Chicken", icon: "🍗" },
];

const TAB_META: Record<Tab, { icon: string; label: string }> = {
  EXPLORE: { icon: "🏡", label: "Explore" },
  ORDERS: { icon: "📦", label: "Plans" },
  KHATA: { icon: "📒", label: "Khata" },
  PROVIDER: { icon: "🏪", label: "Farm" },
  ACCOUNT: { icon: "👤", label: "Account" },
};

const BANNER_W = Dimensions.get("window").width - 28;

function tomorrowIso() {
  const d = new Date(Date.now() + 86400000);
  return d.toISOString().slice(0, 10);
}

export default function App() {
  const [tab, setTab] = useState<Tab>("EXPLORE");
  const [user, setUser] = useState<User | null>(null);
  const [coords, setCoords] = useState({ lat: 18.5204, lng: 73.8567, label: "Pune (Default)" });
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<ProviderDetail | null>(null);
  const [subs, setSubs] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [khatas, setKhatas] = useState<any[]>([]);
  const [sheet, setSheet] = useState<any>(null);
  const [provOrders, setProvOrders] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [phone, setPhone] = useState("9822000010");
  const [otp, setOtp] = useState("123456");

  const loadNearby = async (lat = coords.lat, lng = coords.lng, cat = category, q = search) => {
    try {
      const p = new URLSearchParams({ lat: String(lat), lng: String(lng), radiusKm: "25" });
      if (cat) p.set("category", cat);
      if (q.trim()) p.set("q", q.trim());
      const [provs, b] = await Promise.all([
        api<ProviderSummary[]>(`/api/public/providers/nearby?${p.toString()}`),
        api<PromoBanner[]>("/api/public/banners").catch(() => []),
      ]);
      setProviders(provs);
      setBanners(b);
    } catch (e: any) {
      Alert.alert("Connection", e.message);
    }
  };

  const loadUserData = async (u: User) => {
    try {
      const [s, o, k] = await Promise.all([
        api<any[]>("/api/customer/subscriptions"),
        api<any[]>("/api/customer/orders"),
        api<any[]>("/api/customer/khata"),
      ]);
      setSubs(s);
      setOrders(o);
      setKhatas(k);
      if (u.role === "PROVIDER") {
        const [sh, po] = await Promise.all([
          api<any>("/api/provider/deliveries"),
          api<any[]>("/api/provider/orders"),
        ]);
        setSheet(sh);
        setProvOrders(po);
      }
    } catch {
      // ignore
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNearby();
    if (user) await loadUserData(user);
    setRefreshing(false);
  };

  useEffect(() => {
    loadNearby();
    (async () => {
      const tok = await getToken();
      if (tok) {
        try {
          const me = await api<{ user: User }>("/api/me");
          setUser(me.user);
          loadUserData(me.user);
        } catch {
          await setToken(null);
        }
      }
    })();
  }, []);

  const detectGps = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Denied", "Using Pune default coordinates.");
      return;
    }
    const loc = await Location.getCurrentPositionAsync({});
    const next = {
      lat: Number(loc.coords.latitude.toFixed(5)),
      lng: Number(loc.coords.longitude.toFixed(5)),
      label: `GPS (${loc.coords.latitude.toFixed(3)}, ${loc.coords.longitude.toFixed(3)})`,
    };
    setCoords(next);
    loadNearby(next.lat, next.lng);
  };

  const login = async (p = phone, code = otp) => {
    try {
      const res = await api<{ token: string; user: User }>("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone: p, otp: code }),
      });
      await setToken(res.token);
      setUser(res.user);
      loadUserData(res.user);
      setTab(res.user.role === "PROVIDER" ? "PROVIDER" : "EXPLORE");
      Alert.alert("Welcome", `Logged in as ${res.user.name || res.user.phone}`);
    } catch (e: any) {
      Alert.alert("Login Failed", e.message);
    }
  };

  const logout = async () => {
    await setToken(null);
    setUser(null);
    setTab("ACCOUNT");
  };

  const openProvider = async (id: number) => {
    const d = await api<ProviderDetail>(`/api/public/providers/${id}?lat=${coords.lat}&lng=${coords.lng}`);
    setSelectedProvider(d);
    setTab("EXPLORE");
  };

  const quickSubscribe = async (product: Product, planType: "MONTHLY" | "WEEKLY" | "YEARLY") => {
    if (!user) return setTab("ACCOUNT");
    try {
      await api("/api/customer/subscriptions", {
        method: "POST",
        body: JSON.stringify({
          productId: product.id,
          quantity: 1,
          slot: "MORNING",
          planType,
          startDate: tomorrowIso(),
          paymentMode: "ONLINE",
          deliveryAddress: user.address || "Pune",
        }),
      });
      Alert.alert("Plan Requested", `${planType} plan for ${product.name} sent to provider!`);
      loadUserData(user);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const quickOrderTomorrow = async (product: Product) => {
    if (!user) return setTab("ACCOUNT");
    try {
      await api("/api/customer/orders", {
        method: "POST",
        body: JSON.stringify({
          productId: product.id,
          quantity: 1,
          deliveryDate: tomorrowIso(),
          slot: "MORNING",
          paymentMode: "CASH",
          deliveryAddress: user.address || "Pune",
        }),
      });
      Alert.alert("Order Sent", `Next-day order for ${product.name} sent. Provider will confirm stock.`);
      loadUserData(user);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const pauseTomorrow = async (subId: number) => {
    const tmr = tomorrowIso();
    try {
      await api(`/api/customer/subscriptions/${subId}/pause`, {
        method: "POST",
        body: JSON.stringify({ fromDate: tmr, toDate: tmr, reason: "Paused from mobile app" }),
      });
      Alert.alert("Paused", "Tomorrow's delivery paused. Plan extended by 1 day.");
      if (user) loadUserData(user);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const payOnlineMock = async (providerId: number, amount: number) => {
    try {
      const init = await api<any>("/api/customer/payments/online/init", {
        method: "POST",
        body: JSON.stringify({ providerId, amount }),
      });
      await api("/api/customer/payments/online/verify", {
        method: "POST",
        body: JSON.stringify({
          gatewayOrderId: init.gatewayOrderId,
          gatewayPaymentId: "pay_mob_" + Date.now(),
          signature: "mock_ok",
        }),
      });
      Alert.alert("Paid!", `₹${amount} paid online (₹${init.platformFee} 2% platform split).`);
      if (user) loadUserData(user);
    } catch (e: any) {
      Alert.alert("Payment Error", e.message);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="dark" />
      <View style={s.header}>
        <View style={s.brandRow}>
          <Image source={require("./assets/logo.jpg")} style={s.logo} />
          <View>
            <Text style={s.brandTitle}>DoodhSetu</Text>
            <Text style={s.brandSub}>📍 {coords.label}</Text>
          </View>
        </View>
        <TouchableOpacity style={s.gpsBtn} onPress={detectGps}>
          <Text style={s.gpsBtnText}>Use GPS</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={s.body}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2E7D32" />}
      >
        {/* EXPLORE */}
        {tab === "EXPLORE" && !selectedProvider && (
          <View style={{ gap: 14 }}>
            {/* Swipeable Promotional Banners */}
            {banners.length > 0 && (
              <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -2 }}>
                {banners.map((b) => (
                  <TouchableOpacity
                    key={b.id}
                    activeOpacity={0.9}
                    onPress={() => (b.targetProviderId ? openProvider(b.targetProviderId) : setTab("ORDERS"))}
                    style={[s.promoCard, { width: BANNER_W, backgroundColor: b.bgColor || "#2E7D32" }]}
                  >
                    <View style={{ flex: 1, gap: 4 }}>
                      {b.badge && <Text style={s.promoBadge}>{b.badge}</Text>}
                      <Text style={s.promoTitle}>{b.title}</Text>
                      {b.subtitle && <Text style={s.promoSub} numberOfLines={2}>{b.subtitle}</Text>}
                      {b.ctaText && (
                        <View style={s.promoCta}><Text style={s.promoCtaText}>{b.ctaText} →</Text></View>
                      )}
                    </View>
                    {b.imageUrl && <Image source={{ uri: mediaUrl(b.imageUrl) }} style={s.promoImg} />}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            {/* Quick Actions for logged-in customer */}
            {user && (
              <View style={s.quickRow}>
                <TouchableOpacity style={s.quickBtn} onPress={() => setTab("ORDERS")}>
                  <Text style={s.quickIcon}>⏸️</Text>
                  <Text style={s.quickLabel}>Pause</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.quickBtn} onPress={() => setTab("ORDERS")}>
                  <Text style={s.quickIcon}>📅</Text>
                  <Text style={s.quickLabel}>My Plans</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.quickBtn} onPress={() => setTab("KHATA")}>
                  <Text style={s.quickIcon}>💳</Text>
                  <Text style={s.quickLabel}>Pay Khata</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Search */}
            <TextInput
              style={s.searchBox}
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={() => loadNearby(coords.lat, coords.lng, category, search)}
              placeholder="🔍 Search cow milk, ghee, paneer, eggs..."
              returnKeyType="search"
            />

            {/* Visual Category Tiles */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {CAT_TILES.map((c) => {
                const active = category === c.key;
                return (
                  <TouchableOpacity
                    key={c.key || "ALL"}
                    style={[s.catTile, active && s.catTileActive]}
                    onPress={() => {
                      setCategory(c.key);
                      loadNearby(coords.lat, coords.lng, c.key, search);
                    }}
                  >
                    <Text style={{ fontSize: 20 }}>{c.icon}</Text>
                    <Text style={[s.catLabel, active && { color: "#fff" }]}>{c.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={s.sectionTitle}>Nearby Milk & Farm Providers ({providers.length})</Text>
            {providers.map((p) => (
              <TouchableOpacity key={p.id} style={s.card} onPress={() => openProvider(p.id)}>
                {p.photoUrl && <Image source={{ uri: mediaUrl(p.photoUrl) }} style={s.farmBanner} />}
                <View style={s.rowBetween}>
                  <Text style={s.cardTitle}>{p.farmName}</Text>
                  <Text style={s.badge}>{p.distanceKm} km</Text>
                </View>
                <Text style={s.muted}>{p.address || p.city}</Text>
                {p.animals.length > 0 && <Text style={s.animalText}>🐄 {p.animals.join(" · ")}</Text>}
                <View style={[s.rowBetween, { marginTop: 8 }]}>
                  <Text style={s.price}>From ₹{p.startingPrice ?? "--"}</Text>
                  <Text style={s.link}>View Products →</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* PROVIDER DETAIL */}
        {tab === "EXPLORE" && selectedProvider && (
          <View style={{ gap: 12 }}>
            <TouchableOpacity onPress={() => setSelectedProvider(null)}>
              <Text style={s.link}>← Back to Providers</Text>
            </TouchableOpacity>
            <View style={s.card}>
              {selectedProvider.photoUrl && <Image source={{ uri: mediaUrl(selectedProvider.photoUrl) }} style={s.farmBanner} />}
              <Text style={s.cardTitle}>{selectedProvider.farmName}</Text>
              <Text style={s.muted}>{selectedProvider.description}</Text>
              <Text style={s.muted}>Phone: +91 {selectedProvider.phone} {selectedProvider.fssaiNumber ? `· FSSAI ${selectedProvider.fssaiNumber}` : ""}</Text>
            </View>
            {selectedProvider.products.map((p) => (
              <View key={p.id} style={s.card}>
                <View style={{ flexDirection: "row", gap: 12 }}>
                  {p.photoUrl && <Image source={{ uri: mediaUrl(p.photoUrl) }} style={s.prodImg} />}
                  <View style={{ flex: 1 }}>
                    <View style={s.rowBetween}>
                      <Text style={s.cardTitle}>{p.name}</Text>
                      <Text style={s.price}>₹{p.pricePerUnit}/{p.unit}</Text>
                    </View>
                    {p.qualityInfo && <Text style={s.animalText}>{p.qualityInfo}</Text>}
                    <Text style={s.muted}>Tomorrow stock: {p.availableTomorrow} / {p.dailyCapacity}</Text>
                  </View>
                </View>
                <View style={s.btnRow}>
                  <TouchableOpacity style={s.primaryBtn} onPress={() => quickSubscribe(p, "MONTHLY")}>
                    <Text style={s.primaryBtnText}>Monthly Plan</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={s.outlineBtn} onPress={() => quickOrderTomorrow(p)}>
                    <Text style={s.outlineBtnText}>Order Tomorrow</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* ORDERS & PLANS */}
        {tab === "ORDERS" && (
          <View style={{ gap: 12 }}>
            <Text style={s.sectionTitle}>My Plans ({subs.length})</Text>
            {subs.map((sub) => (
              <View key={sub.id} style={s.card}>
                <Text style={s.cardTitle}>{sub.productName} ({sub.planType})</Text>
                <Text style={s.muted}>{sub.providerName} · {sub.quantity} {sub.unit} · {sub.status}</Text>
                {sub.status === "ACTIVE" && (
                  <TouchableOpacity style={[s.outlineBtn, { marginTop: 8 }]} onPress={() => pauseTomorrow(sub.id)}>
                    <Text style={s.outlineBtnText}>⏸️ Pause Tomorrow</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
            <Text style={s.sectionTitle}>Next-Day Orders ({orders.length})</Text>
            {orders.map((o) => (
              <View key={o.id} style={s.card}>
                <Text style={s.cardTitle}>{o.productName} × {o.quantity}</Text>
                <Text style={s.muted}>{o.deliveryDate} · {o.status} · ₹{o.amount}</Text>
              </View>
            ))}
          </View>
        )}

        {/* KHATA */}
        {tab === "KHATA" && (
          <View style={{ gap: 12 }}>
            <Text style={s.sectionTitle}>My Digital Khata</Text>
            {khatas.map((k) => (
              <View key={k.providerId} style={s.card}>
                <Text style={s.cardTitle}>{k.providerName}</Text>
                <Text style={s.price}>Balance Due: ₹{k.balance}</Text>
                {k.balance > 0 && (
                  <TouchableOpacity style={[s.primaryBtn, { marginTop: 8 }]} onPress={() => payOnlineMock(k.providerId, k.balance)}>
                    <Text style={s.primaryBtnText}>💳 Pay ₹{k.balance} Online</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {/* PROVIDER */}
        {tab === "PROVIDER" && user?.role === "PROVIDER" && (
          <View style={{ gap: 12 }}>
            <Text style={s.sectionTitle}>Today&apos;s Delivery Sheet</Text>
            {sheet?.deliveries?.map((d: any) => (
              <View key={d.id} style={s.card}>
                <Text style={s.cardTitle}>{d.customerName || d.customerPhone}</Text>
                <Text style={s.muted}>{d.productName} × {d.quantity} ({d.slot}) · {d.status}</Text>
                {d.status !== "DELIVERED" && (
                  <TouchableOpacity
                    style={[s.primaryBtn, { marginTop: 8 }]}
                    onPress={async () => {
                      await api(`/api/provider/deliveries/${d.id}`, { method: "PATCH", body: JSON.stringify({ status: "DELIVERED" }) });
                      loadUserData(user);
                    }}
                  >
                    <Text style={s.primaryBtnText}>✓ Mark Delivered</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
            <Text style={s.sectionTitle}>Pending Order Requests</Text>
            {provOrders.filter((o) => o.status === "REQUESTED").map((o) => (
              <View key={o.id} style={s.card}>
                <Text style={s.cardTitle}>{o.productName} × {o.quantity} ({o.deliveryDate})</Text>
                <Text style={s.muted}>Customer: {o.customerName || o.customerPhone}</Text>
                <View style={s.btnRow}>
                  <TouchableOpacity
                    style={s.primaryBtn}
                    onPress={async () => {
                      await api(`/api/provider/orders/${o.id}/confirm`, { method: "POST", body: JSON.stringify({}) });
                      loadUserData(user);
                    }}
                  >
                    <Text style={s.primaryBtnText}>Confirm Available</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={s.outlineBtn}
                    onPress={async () => {
                      await api(`/api/provider/orders/${o.id}/reject`, { method: "POST", body: JSON.stringify({}) });
                      loadUserData(user);
                    }}
                  >
                    <Text style={s.outlineBtnText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* ACCOUNT / LOGIN */}
        {tab === "ACCOUNT" && (
          <View style={s.card}>
            {user ? (
              <View style={{ gap: 8, alignItems: "center" }}>
                {user.photoUrl && <Image source={{ uri: mediaUrl(user.photoUrl) }} style={s.avatar} />}
                <Text style={s.cardTitle}>{user.name || user.phone}</Text>
                <Text style={s.muted}>+91 {user.phone} · Role: {user.role}</Text>
                <TouchableOpacity style={[s.outlineBtn, { width: "100%", marginTop: 6 }]} onPress={logout}>
                  <Text style={s.outlineBtnText}>Logout</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                <Text style={s.cardTitle}>Mobile Number Login (OTP)</Text>
                <TextInput style={s.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="10-digit mobile" />
                <TextInput style={s.input} value={otp} onChangeText={setOtp} keyboardType="number-pad" placeholder="OTP (123456 in dev)" />
                <TouchableOpacity style={s.primaryBtn} onPress={() => login()}>
                  <Text style={s.primaryBtnText}>Verify & Login</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.outlineBtn} onPress={() => login("9822000010", "123456")}>
                  <Text style={s.outlineBtnText}>Demo Customer (Aarav)</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.outlineBtn} onPress={() => login("9822000001", "123456")}>
                  <Text style={s.outlineBtnText}>Demo Provider (Sahyadri Gaushala)</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Bottom Tabs with Icons */}
      <View style={s.tabBar}>
        {(["EXPLORE", "ORDERS", "KHATA", ...(user?.role === "PROVIDER" ? ["PROVIDER"] : []), "ACCOUNT"] as Tab[]).map((t) => (
          <TouchableOpacity key={t} style={s.tabItem} onPress={() => { setSelectedProvider(null); setTab(t); }}>
            <Text style={{ fontSize: 18 }}>{TAB_META[t].icon}</Text>
            <Text style={[s.tabText, tab === t && s.tabActive]}>{TAB_META[t].label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f7faf7" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 14, backgroundColor: "#fff", borderBottomWidth: 1, borderColor: "#e6f2e7" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 40, height: 40, borderRadius: 10 },
  prodImg: { width: 72, height: 72, borderRadius: 12, backgroundColor: "#eef9f0" },
  farmBanner: { width: "100%", height: 135, borderRadius: 12, marginBottom: 10, backgroundColor: "#eef9f0" },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: "#eef9f0" },
  brandTitle: { fontSize: 18, fontWeight: "800", color: "#1b4e1e" },
  brandSub: { fontSize: 11, color: "#666" },
  gpsBtn: { backgroundColor: "#eef9f0", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  gpsBtnText: { color: "#2E7D32", fontWeight: "700", fontSize: 12 },
  body: { flex: 1, padding: 14 },
  promoCard: { borderRadius: 18, padding: 16, flexDirection: "row", alignItems: "center", gap: 12, marginRight: 8 },
  promoBadge: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.22)", color: "#fff", fontSize: 10, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  promoTitle: { color: "#fff", fontSize: 16, fontWeight: "800" },
  promoSub: { color: "rgba(255,255,255,0.9)", fontSize: 12 },
  promoCta: { alignSelf: "flex-start", backgroundColor: "#fff", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, marginTop: 4 },
  promoCtaText: { color: "#1a241b", fontSize: 11, fontWeight: "800" },
  promoImg: { width: 84, height: 84, borderRadius: 14, borderWidth: 2, borderColor: "rgba(255,255,255,0.35)" },
  quickRow: { flexDirection: "row", gap: 8 },
  quickBtn: { flex: 1, backgroundColor: "#fff", borderRadius: 14, paddingVertical: 10, alignItems: "center", borderWidth: 1, borderColor: "#e6f2e7" },
  quickIcon: { fontSize: 18 },
  quickLabel: { fontSize: 11, fontWeight: "700", color: "#1b4e1e", marginTop: 2 },
  searchBox: { backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: "#dcead9", paddingHorizontal: 14, paddingVertical: 10, fontSize: 13 },
  catTile: { backgroundColor: "#fff", borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14, alignItems: "center", borderWidth: 1, borderColor: "#e6f2e7", minWidth: 68 },
  catTileActive: { backgroundColor: "#2E7D32", borderColor: "#2E7D32" },
  catLabel: { fontSize: 11, fontWeight: "700", color: "#333", marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#1a241b" },
  card: { backgroundColor: "#fff", borderRadius: 16, padding: 14, borderWidth: 1, borderColor: "#e6f2e7" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { fontSize: 15, fontWeight: "700", color: "#1a241b" },
  badge: { fontSize: 11, fontWeight: "700", color: "#2E7D32", backgroundColor: "#eef9f0", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  muted: { fontSize: 12, color: "#555", marginTop: 2 },
  animalText: { fontSize: 12, color: "#2E7D32", marginTop: 4, fontWeight: "600" },
  price: { fontSize: 14, fontWeight: "800", color: "#1b4e1e", marginTop: 2 },
  link: { fontSize: 13, fontWeight: "700", color: "#1E88E5" },
  btnRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  primaryBtn: { flex: 1, backgroundColor: "#2E7D32", paddingVertical: 10, borderRadius: 12, alignItems: "center" },
  primaryBtnText: { color: "#fff", fontWeight: "700", fontSize: 12 },
  outlineBtn: { flex: 1, borderWidth: 1, borderColor: "#2E7D32", paddingVertical: 10, borderRadius: 12, alignItems: "center" },
  outlineBtnText: { color: "#2E7D32", fontWeight: "700", fontSize: 12 },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 10, padding: 10, fontSize: 14 },
  tabBar: { flexDirection: "row", backgroundColor: "#fff", borderTopWidth: 1, borderColor: "#e6f2e7", paddingVertical: 8 },
  tabItem: { flex: 1, alignItems: "center", gap: 2 },
  tabText: { fontSize: 10, fontWeight: "700", color: "#777" },
  tabActive: { color: "#2E7D32" },
});
