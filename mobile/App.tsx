import React, { useEffect, useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  Modal,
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
type PlanType = "ONE_DAY" | "WEEKLY" | "MONTHLY" | "YEARLY";
type Slot = "MORNING" | "EVENING";
type PaymentMode = "ONLINE" | "CASH";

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
  morningDelivery?: boolean;
  eveningDelivery?: boolean;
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

interface PlanQuote {
  planType: PlanType;
  days: number;
  unitPrice: number;
  discountPct: number;
  dailyAmount: number;
  totalAmount: number;
}

interface CartItem {
  key: string;
  kind: "PLAN" | "ORDER";
  providerName: string;
  product: Product;
  quantity: number;
  planType?: PlanType;
  date: string;
  slot: Slot;
  paymentMode: PaymentMode;
  address: string;
  note: string;
  estimatedTotal: number;
}

const CAT_TILES = [
  { key: "", label: "All", icon: "🌿" },
  { key: "MILK", label: "Milk", icon: "🥛" },
  { key: "GHEE", label: "Ghee", icon: "🍯" },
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

function offsetDateIso(daysAhead: number) {
  const d = new Date(Date.now() + daysAhead * 86400000);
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

  // Login inputs
  const [phone, setPhone] = useState("9822000010");
  const [otp, setOtp] = useState("123456");

  // Plan / Order Config Modal state
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [modalKind, setModalKind] = useState<"PLAN" | "ORDER">("PLAN");
  const [quotes, setQuotes] = useState<PlanQuote[]>([]);
  const [mQty, setMQty] = useState(1);
  const [mPlan, setMPlan] = useState<PlanType>("MONTHLY");
  const [mDate, setMDate] = useState(offsetDateIso(1));
  const [mSlot, setMSlot] = useState<Slot>("MORNING");
  const [mPayMode, setMPayMode] = useState<PaymentMode>("ONLINE");
  const [mAddress, setMAddress] = useState("");
  const [mNote, setMNote] = useState("");

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [submittingCart, setSubmittingCart] = useState(false);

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

  // ---- Proper Plan / Order Modal ----
  const openConfigModal = async (product: Product, kind: "PLAN" | "ORDER") => {
    if (!user) {
      Alert.alert("Login Required", "Please login first to start a plan or place an order.");
      setTab("ACCOUNT");
      return;
    }
    setModalProduct(product);
    setModalKind(kind);
    setMQty(1);
    setMPlan("MONTHLY");
    setMDate(offsetDateIso(1));
    setMSlot("MORNING");
    setMPayMode(kind === "PLAN" ? "ONLINE" : "CASH");
    setMAddress(user.address || "Pune");
    setMNote("");
    if (kind === "PLAN") {
      try {
        const q = await api<PlanQuote[]>(`/api/public/products/${product.id}/quotes?quantity=1`);
        setQuotes(q);
      } catch {
        setQuotes([]);
      }
    } else {
      setQuotes([]);
    }
  };

  const changeModalQty = async (delta: number) => {
    const next = Math.max(0.5, Number((mQty + delta).toFixed(2)));
    setMQty(next);
    if (modalProduct && modalKind === "PLAN") {
      try {
        const q = await api<PlanQuote[]>(`/api/public/products/${modalProduct.id}/quotes?quantity=${next}`);
        setQuotes(q);
      } catch {
        // ignore
      }
    }
  };

  const addToCart = () => {
    if (!modalProduct || !selectedProvider) return;
    if (!mAddress.trim()) {
      Alert.alert("Address Required", "Please enter your delivery address.");
      return;
    }
    const chosenQuote = quotes.find((q) => q.planType === mPlan);
    const estTotal =
      modalKind === "PLAN"
        ? chosenQuote?.totalAmount ?? Number((modalProduct.pricePerUnit * mQty * 30).toFixed(2))
        : Number((modalProduct.pricePerUnit * mQty).toFixed(2));

    const item: CartItem = {
      key: `${Date.now()}-${Math.random()}`,
      kind: modalKind,
      providerName: selectedProvider.farmName,
      product: modalProduct,
      quantity: mQty,
      planType: modalKind === "PLAN" ? mPlan : undefined,
      date: mDate,
      slot: mSlot,
      paymentMode: mPayMode,
      address: mAddress.trim(),
      note: mNote.trim(),
      estimatedTotal: estTotal,
    };
    setCart((prev) => [...prev, item]);
    setModalProduct(null);
    Alert.alert("Added to Cart 🛒", `${modalProduct.name} added! Tap the Cart bar below to review & final submit.`);
  };

  const removeCartItem = (key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  };

  const submitCart = async () => {
    if (!user || cart.length === 0) return;
    setSubmittingCart(true);
    let okCount = 0;
    const errors: string[] = [];
    const remaining: CartItem[] = [];

    for (const item of cart) {
      try {
        if (item.kind === "PLAN") {
          await api("/api/customer/subscriptions", {
            method: "POST",
            body: JSON.stringify({
              productId: item.product.id,
              quantity: item.quantity,
              slot: item.slot,
              planType: item.planType,
              startDate: item.date,
              paymentMode: item.paymentMode,
              deliveryAddress: item.address,
              note: item.note || undefined,
            }),
          });
        } else {
          await api("/api/customer/orders", {
            method: "POST",
            body: JSON.stringify({
              productId: item.product.id,
              quantity: item.quantity,
              deliveryDate: item.date,
              slot: item.slot,
              paymentMode: item.paymentMode,
              deliveryAddress: item.address,
              note: item.note || undefined,
            }),
          });
        }
        okCount++;
      } catch (e: any) {
        errors.push(`${item.product.name}: ${e.message}`);
        remaining.push(item);
      }
    }

    setSubmittingCart(false);
    setCart(remaining);
    await loadUserData(user);

    if (errors.length === 0) {
      setCartOpen(false);
      setSelectedProvider(null);
      setTab("ORDERS");
      Alert.alert(
        "Submitted Successfully! ✅",
        `${okCount} request(s) sent to the provider(s). They will confirm stock availability shortly.`
      );
    } else {
      Alert.alert(
        `Submitted ${okCount}, Failed ${errors.length}`,
        errors.join("\n")
      );
    }
  };

  const pauseTomorrow = async (subId: number) => {
    const tmr = offsetDateIso(1);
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

  const cartTotal = cart.reduce((sum, i) => sum + i.estimatedTotal, 0);

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="dark" />
      <View style={s.header}>
        <View style={s.brandRow}>
          <Image source={require("./assets/logo.jpg")} style={s.logo} resizeMode="contain" />
          <View>
            <Text style={s.brandTitle}>GavranSetu</Text>
            <Text style={s.brandSub}>📍 {coords.label}</Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {cart.length > 0 && (
            <TouchableOpacity style={s.cartHeaderBtn} onPress={() => setCartOpen(true)}>
              <Text style={s.cartHeaderText}>🛒 {cart.length}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={s.gpsBtn} onPress={detectGps}>
            <Text style={s.gpsBtnText}>Use GPS</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={s.body}
        contentContainerStyle={{ paddingBottom: cart.length > 0 ? 96 : 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2E7D32" />}
      >
        {/* EXPLORE */}
        {tab === "EXPLORE" && !selectedProvider && (
          <View style={{ gap: 14 }}>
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

            <TextInput
              style={s.searchBox}
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={() => loadNearby(coords.lat, coords.lng, category, search)}
              placeholder="🔍 Search cow milk, ghee, paneer, eggs..."
              returnKeyType="search"
            />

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
                  <TouchableOpacity style={s.primaryBtn} onPress={() => openConfigModal(p, "PLAN")}>
                    <Text style={s.primaryBtnText}>📅 Choose Plan</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={s.outlineBtn} onPress={() => openConfigModal(p, "ORDER")}>
                    <Text style={s.outlineBtnText}>🛒 Order Tomorrow</Text>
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

      {/* Floating Cart Bar */}
      {cart.length > 0 && (
        <TouchableOpacity style={s.floatingCart} onPress={() => setCartOpen(true)}>
          <View>
            <Text style={s.floatingCartTitle}>🛒 {cart.length} item{cart.length > 1 ? "s" : ""} in Cart</Text>
            <Text style={s.floatingCartSub}>Est. Total ₹{cartTotal.toFixed(0)}</Text>
          </View>
          <View style={s.floatingCartBtn}>
            <Text style={s.floatingCartBtnText}>View & Submit →</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Bottom Tabs with Icons */}
      <View style={s.tabBar}>
        {(["EXPLORE", "ORDERS", "KHATA", ...(user?.role === "PROVIDER" ? ["PROVIDER"] : []), "ACCOUNT"] as Tab[]).map((t) => (
          <TouchableOpacity key={t} style={s.tabItem} onPress={() => { setSelectedProvider(null); setTab(t); }}>
            <Text style={{ fontSize: 18 }}>{TAB_META[t].icon}</Text>
            <Text style={[s.tabText, tab === t && s.tabActive]}>{TAB_META[t].label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* PROPER PLAN / ORDER POPUP MODAL */}
      <Modal visible={!!modalProduct} animationType="slide" transparent onRequestClose={() => setModalProduct(null)}>
        <View style={s.modalBackdrop}>
          <View style={s.modalSheet}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
              <View style={s.rowBetween}>
                <Text style={s.modalTitle}>
                  {modalKind === "PLAN" ? "📅 Start Plan" : "🛒 Order Tomorrow"} — {modalProduct?.name}
                </Text>
                <TouchableOpacity onPress={() => setModalProduct(null)}>
                  <Text style={{ fontSize: 22, color: "#666", fontWeight: "700" }}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Quantity Stepper */}
              <View style={s.rowBetween}>
                <Text style={s.fieldLabel}>Quantity ({modalProduct?.unit})</Text>
                <View style={s.stepper}>
                  <TouchableOpacity style={s.stepBtn} onPress={() => changeModalQty(-0.5)}>
                    <Text style={s.stepBtnText}>−</Text>
                  </TouchableOpacity>
                  <Text style={s.stepVal}>{mQty}</Text>
                  <TouchableOpacity style={s.stepBtn} onPress={() => changeModalQty(0.5)}>
                    <Text style={s.stepBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Plan Cards (One Day / Weekly / Monthly / Yearly) */}
              {modalKind === "PLAN" && quotes.length > 0 && (
                <View style={{ gap: 8 }}>
                  <Text style={s.fieldLabel}>Select Plan</Text>
                  <View style={s.planGrid}>
                    {quotes.map((q) => {
                      const active = mPlan === q.planType;
                      return (
                        <TouchableOpacity
                          key={q.planType}
                          style={[s.planCard, active && s.planCardActive]}
                          onPress={() => setMPlan(q.planType)}
                        >
                          <View style={s.rowBetween}>
                            <Text style={[s.planName, active && { color: "#1b4e1e" }]}>{q.planType.replace("_", " ")}</Text>
                            {q.discountPct > 0 && <Text style={s.discTag}>-{q.discountPct}%</Text>}
                          </View>
                          <Text style={s.muted}>₹{q.dailyAmount}/day · {q.days}d</Text>
                          <Text style={s.price}>₹{q.totalAmount}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Start / Delivery Date */}
              <View style={{ gap: 6 }}>
                <Text style={s.fieldLabel}>{modalKind === "PLAN" ? "Start Date" : "Delivery Date"}</Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {[
                    { label: "Tomorrow", val: offsetDateIso(1) },
                    { label: "Day After", val: offsetDateIso(2) },
                  ].map((d) => (
                    <TouchableOpacity
                      key={d.label}
                      style={[s.chip, mDate === d.val && s.chipActive]}
                      onPress={() => setMDate(d.val)}
                    >
                      <Text style={[s.chipText, mDate === d.val && { color: "#fff" }]}>{d.label} ({d.val.slice(5)})</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput style={s.input} value={mDate} onChangeText={setMDate} placeholder="YYYY-MM-DD" />
              </View>

              {/* Slot & Payment Mode */}
              <View style={{ gap: 6 }}>
                <Text style={s.fieldLabel}>Delivery Slot</Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {(["MORNING", "EVENING"] as Slot[]).map((sl) => (
                    <TouchableOpacity key={sl} style={[s.chip, mSlot === sl && s.chipActive]} onPress={() => setMSlot(sl)}>
                      <Text style={[s.chipText, mSlot === sl && { color: "#fff" }]}>
                        {sl === "MORNING" ? "🌅 Morning" : "🌇 Evening"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={s.fieldLabel}>Payment Mode</Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {(["ONLINE", "CASH"] as PaymentMode[]).map((pm) => (
                    <TouchableOpacity key={pm} style={[s.chip, mPayMode === pm && s.chipActive]} onPress={() => setMPayMode(pm)}>
                      <Text style={[s.chipText, mPayMode === pm && { color: "#fff" }]}>
                        {pm === "ONLINE" ? "💳 Online (UPI/Card)" : "💵 Cash (Khata)"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Address & Note */}
              <View style={{ gap: 6 }}>
                <Text style={s.fieldLabel}>Delivery Address</Text>
                <TextInput style={s.input} value={mAddress} onChangeText={setMAddress} placeholder="Flat / Society / Landmark" />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={s.fieldLabel}>Note for Provider (optional)</Text>
                <TextInput style={s.input} value={mNote} onChangeText={setMNote} placeholder="e.g. Ring bell once / leave at gate" />
              </View>

              <View style={s.btnRow}>
                <TouchableOpacity style={s.outlineBtn} onPress={() => setModalProduct(null)}>
                  <Text style={s.outlineBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.primaryBtn} onPress={addToCart}>
                  <Text style={s.primaryBtnText}>🛒 Add to Cart</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* CART REVIEW & FINAL SUBMIT MODAL */}
      <Modal visible={cartOpen} animationType="slide" transparent onRequestClose={() => setCartOpen(false)}>
        <View style={s.modalBackdrop}>
          <View style={s.modalSheet}>
            <View style={[s.rowBetween, { marginBottom: 10 }]}>
              <Text style={s.modalTitle}>🛒 Your Cart ({cart.length})</Text>
              <TouchableOpacity onPress={() => setCartOpen(false)}>
                <Text style={{ fontSize: 22, color: "#666", fontWeight: "700" }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ gap: 10 }}>
              {cart.length === 0 ? (
                <Text style={s.muted}>Your cart is empty.</Text>
              ) : (
                cart.map((c) => (
                  <View key={c.key} style={s.cartItemCard}>
                    <View style={s.rowBetween}>
                      <Text style={s.cardTitle}>
                        {c.product.name} ({c.kind === "PLAN" ? c.planType?.replace("_", " ") : "1-Time"})
                      </Text>
                      <TouchableOpacity onPress={() => removeCartItem(c.key)}>
                        <Text style={{ color: "#dc2626", fontWeight: "700", fontSize: 13 }}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={s.muted}>
                      {c.providerName} · {c.quantity} {c.product.unit} · {c.slot} · {c.date}
                    </Text>
                    <View style={[s.rowBetween, { marginTop: 4 }]}>
                      <Text style={s.muted}>Pay: {c.paymentMode} · {c.address}</Text>
                      <Text style={s.price}>₹{c.estimatedTotal}</Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>

            {cart.length > 0 && (
              <View style={{ marginTop: 14, gap: 10, borderTopWidth: 1, borderColor: "#e6f2e7", paddingTop: 12 }}>
                <View style={s.rowBetween}>
                  <Text style={s.cardTitle}>Estimated Total</Text>
                  <Text style={[s.price, { fontSize: 18 }]}>₹{cartTotal.toFixed(2)}</Text>
                </View>
                <Text style={s.muted}>Provider will confirm stock availability before delivery starts.</Text>
                <TouchableOpacity
                  disabled={submittingCart}
                  style={[s.primaryBtn, { flex: 0, paddingVertical: 13, opacity: submittingCart ? 0.6 : 1 }]}
                  onPress={submitCart}
                >
                  <Text style={[s.primaryBtnText, { fontSize: 14 }]}>
                    {submittingCart ? "Submitting..." : `✓ Final Submit (${cart.length} item${cart.length > 1 ? "s" : ""})`}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f7faf7" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 14, backgroundColor: "#fff", borderBottomWidth: 1, borderColor: "#e6f2e7" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 44, height: 44, borderRadius: 12, borderWidth: 1.5, borderColor: "#d6f0da", backgroundColor: "#fff" },
  prodImg: { width: 72, height: 72, borderRadius: 12, backgroundColor: "#eef9f0" },
  farmBanner: { width: "100%", height: 135, borderRadius: 12, marginBottom: 10, backgroundColor: "#eef9f0" },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: "#eef9f0" },
  brandTitle: { fontSize: 18, fontWeight: "800", color: "#1b4e1e" },
  brandSub: { fontSize: 11, color: "#666" },
  gpsBtn: { backgroundColor: "#eef9f0", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  gpsBtnText: { color: "#2E7D32", fontWeight: "700", fontSize: 12 },
  cartHeaderBtn: { backgroundColor: "#2E7D32", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  cartHeaderText: { color: "#fff", fontWeight: "800", fontSize: 12 },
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
  primaryBtn: { flex: 1, backgroundColor: "#2E7D32", paddingVertical: 11, borderRadius: 12, alignItems: "center" },
  primaryBtnText: { color: "#fff", fontWeight: "700", fontSize: 12 },
  outlineBtn: { flex: 1, borderWidth: 1, borderColor: "#2E7D32", paddingVertical: 11, borderRadius: 12, alignItems: "center" },
  outlineBtnText: { color: "#2E7D32", fontWeight: "700", fontSize: 12 },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 10, padding: 10, fontSize: 14, backgroundColor: "#fff" },
  tabBar: { flexDirection: "row", backgroundColor: "#fff", borderTopWidth: 1, borderColor: "#e6f2e7", paddingVertical: 8 },
  tabItem: { flex: 1, alignItems: "center", gap: 2 },
  tabText: { fontSize: 10, fontWeight: "700", color: "#777" },
  tabActive: { color: "#2E7D32" },
  floatingCart: { position: "absolute", left: 14, right: 14, bottom: 68, backgroundColor: "#1b4e1e", borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 8, elevation: 6 },
  floatingCartTitle: { color: "#fff", fontWeight: "800", fontSize: 13 },
  floatingCartSub: { color: "#d6f0da", fontSize: 11 },
  floatingCartBtn: { backgroundColor: "#fff", paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  floatingCartBtnText: { color: "#1b4e1e", fontWeight: "800", fontSize: 12 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  modalSheet: { backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "88%" },
  modalTitle: { fontSize: 17, fontWeight: "800", color: "#1a241b", flex: 1 },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: "#444" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#eef9f0", alignItems: "center", justifyContent: "center" },
  stepBtnText: { fontSize: 18, fontWeight: "800", color: "#2E7D32" },
  stepVal: { fontSize: 16, fontWeight: "800", minWidth: 32, textAlign: "center" },
  planGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  planCard: { width: "48%", borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 10, backgroundColor: "#fafafa" },
  planCardActive: { borderColor: "#2E7D32", backgroundColor: "#eef9f0", borderWidth: 2 },
  planName: { fontSize: 12, fontWeight: "800", color: "#222" },
  discTag: { fontSize: 10, fontWeight: "800", color: "#2E7D32", backgroundColor: "#d6f0da", paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6 },
  chip: { flex: 1, paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: "#dcead9", alignItems: "center", backgroundColor: "#fff" },
  chipActive: { backgroundColor: "#2E7D32", borderColor: "#2E7D32" },
  chipText: { fontSize: 12, fontWeight: "700", color: "#333" },
  cartItemCard: { backgroundColor: "#f7faf7", borderRadius: 14, padding: 12, borderWidth: 1, borderColor: "#e6f2e7" },
});
