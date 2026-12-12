export type Role = "CUSTOMER" | "PROVIDER" | "DELIVERY" | "ADMIN";
export type Language = "EN" | "HI" | "MR";
export type AnimalType = "COW" | "BUFFALO" | "GOAT" | "SHEEP" | "CAMEL" | "HEN" | "DUCK" | "OTHER";
export type ProductCategory =
  | "MILK" | "CURD" | "PANEER" | "GHEE" | "BUTTER" | "BUTTERMILK"
  | "KHOVA" | "CHEESE" | "SWEETS" | "EGGS" | "CHICKEN" | "VEGETABLES" | "OTHER";
export type Unit = "LITRE" | "ML_500" | "KG" | "GRAM_500" | "GRAM_250" | "PIECE" | "DOZEN" | "PACKET";
export type PlanType = "ONE_DAY" | "WEEKLY" | "MONTHLY" | "YEARLY";
export type Slot = "MORNING" | "EVENING";
export type PaymentMode = "CASH" | "ONLINE";

export interface UserDto {
  id: number;
  phone: string;
  name?: string;
  role: Role;
  language: Language;
  address?: string;
  latitude?: number;
  longitude?: number;
  whatsappOptIn: boolean;
  referralCode?: string;
  photoUrl?: string;
}

export interface AuthResponse {
  token: string;
  user: UserDto;
  newUser: boolean;
  providerId?: number | null;
}

export interface ProviderSummary {
  id: number;
  farmName: string;
  city?: string;
  address?: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  deliveryRadiusKm: number;
  deliversToYou: boolean;
  ratingAvg: number;
  ratingCount: number;
  verified: boolean;
  featured: boolean;
  photoUrl?: string;
  animals: string[];
  categories: ProductCategory[];
  startingPrice?: number;
}

export interface AnimalDto {
  id: number;
  type: AnimalType;
  breed?: string;
  count: number;
  notes?: string;
  photoUrl?: string;
}

export interface ProductDto {
  id: number;
  providerId: number;
  name: string;
  category: ProductCategory;
  animalSource?: AnimalType;
  unit: Unit;
  pricePerUnit: number;
  dailyCapacity: number;
  weeklyDiscountPct: number;
  monthlyDiscountPct: number;
  yearlyDiscountPct: number;
  qualityInfo?: string;
  description?: string;
  photoUrl?: string;
  subscriptionAllowed: boolean;
  active: boolean;
  availableTomorrow: number;
}

export interface ReviewDto {
  id: number;
  customerName?: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface ProviderDetail {
  id: number;
  farmName: string;
  description?: string;
  address?: string;
  city?: string;
  pincode?: string;
  latitude: number;
  longitude: number;
  distanceKm?: number;
  deliveryRadiusKm: number;
  phone: string;
  ownerName?: string;
  fssaiNumber?: string;
  upiId?: string;
  photoUrl?: string;
  verified: boolean;
  featured: boolean;
  morningDelivery: boolean;
  eveningDelivery: boolean;
  orderCutoffTime?: string;
  ratingAvg: number;
  ratingCount: number;
  animals: AnimalDto[];
  products: ProductDto[];
  reviews: ReviewDto[];
}

export interface PlanQuote {
  planType: PlanType;
  days: number;
  unitPrice: number;
  discountPct: number;
  dailyAmount: number;
  totalAmount: number;
}

export interface PauseDto {
  id: number;
  fromDate: string;
  toDate: string;
  reason?: string;
}

export interface SubscriptionDto {
  id: number;
  customerId: number;
  customerName?: string;
  customerPhone: string;
  providerId: number;
  providerName: string;
  productId: number;
  productName: string;
  unit: Unit;
  quantity: number;
  slot: Slot;
  planType: PlanType;
  startDate: string;
  endDate: string;
  status: string;
  paymentMode: PaymentMode;
  unitPrice: number;
  discountPct: number;
  dailyAmount: number;
  estimatedTotal: number;
  deliveryAddress?: string;
  note?: string;
  providerNote?: string;
  pauses: PauseDto[];
  createdAt: string;
}

export interface OrderDto {
  id: number;
  customerId: number;
  customerName?: string;
  customerPhone: string;
  providerId: number;
  providerName: string;
  productId: number;
  productName: string;
  unit: Unit;
  quantity: number;
  deliveryDate: string;
  slot: Slot;
  status: string;
  paymentMode: PaymentMode;
  unitPrice: number;
  amount: number;
  deliveryAddress?: string;
  note?: string;
  providerNote?: string;
  createdAt: string;
}

export interface DeliveryDto {
  id: number;
  deliveryDate: string;
  slot: Slot;
  customerId: number;
  customerName?: string;
  customerPhone: string;
  address?: string;
  providerId: number;
  providerName: string;
  productId: number;
  productName: string;
  unit: Unit;
  quantity: number;
  amount: number;
  status: "SCHEDULED" | "DELIVERED" | "SKIPPED";
  subscriptionId?: number;
  orderId?: number;
  note?: string;
}

export interface ProductTotal {
  productId: number;
  productName: string;
  unit: Unit;
  quantity: number;
  amount: number;
}

export interface DailySheet {
  date: string;
  totalStops: number;
  productTotals: ProductTotal[];
  deliveries: DeliveryDto[];
}

export interface LedgerEntryDto {
  id: number;
  entryDate: string;
  type: "CHARGE" | "PAYMENT" | "ADJUSTMENT";
  amount: number;
  paymentMode?: PaymentMode;
  description?: string;
}

export interface KhataDto {
  providerId: number;
  providerName: string;
  customerId: number;
  customerName?: string;
  customerPhone: string;
  balance: number;
  entries: LedgerEntryDto[];
}

export interface DueDto {
  customerId: number;
  customerName?: string;
  customerPhone: string;
  balance: number;
}

export interface OnlinePaymentOrder {
  paymentId: number;
  gatewayOrderId: string;
  keyId: string;
  amount: number;
  platformFee: number;
  mock: boolean;
}

export interface ProviderDashboard {
  providerId: number;
  farmName: string;
  pendingOrders: number;
  pendingSubscriptions: number;
  todayStops: number;
  todayAmount: number;
  outstandingDues: number;
  activeSubscriptions: number;
}

export interface ProviderMonthly {
  month: string;
  deliveredAmount: number;
  collected: number;
  collectedCash: number;
  collectedOnline: number;
  platformFees: number;
  outstandingDues: number;
  activeSubscriptions: number;
  customers: number;
  productTotals: ProductTotal[];
  daily: { date: string; amount: number }[];
}

export interface CustomerBill {
  month: string;
  providerId: number;
  providerName: string;
  customerId: number;
  customerName?: string;
  customerPhone: string;
  openingBalance: number;
  charges: number;
  payments: number;
  closingBalance: number;
  deliveries: DeliveryDto[];
  entries: LedgerEntryDto[];
}

export interface AdminSummary {
  customers: number;
  providers: number;
  pendingVerification: number;
  activeSubscriptions: number;
  collectedThisMonth: number;
  platformFeesThisMonth: number;
}

export const UNIT_LABEL: Record<Unit, string> = {
  LITRE: "L",
  ML_500: "500 ml",
  KG: "kg",
  GRAM_500: "500 g",
  GRAM_250: "250 g",
  PIECE: "pc",
  DOZEN: "dozen",
  PACKET: "pack",
};

export const CATEGORIES: ProductCategory[] = [
  "MILK", "CURD", "PANEER", "GHEE", "BUTTER", "BUTTERMILK", "EGGS", "CHICKEN", "VEGETABLES", "OTHER",
];

export const CATEGORY_ICON: Record<ProductCategory, string> = {
  MILK: "🥛",
  CURD: "🥣",
  PANEER: "🧀",
  GHEE: "🫕",
  BUTTER: "🧈",
  BUTTERMILK: "🥤",
  KHOVA: "🍮",
  CHEESE: "🧀",
  SWEETS: "🍬",
  EGGS: "🥚",
  CHICKEN: "🍗",
  VEGETABLES: "🥬",
  OTHER: "🧺",
};

export interface PromoBanner {
  id: number;
  title: string;
  subtitle?: string;
  badge?: string;
  ctaText?: string;
  targetProviderId?: number | null;
  imageUrl?: string;
  bgColor?: string;
  displayOrder: number;
  active: boolean;
}
