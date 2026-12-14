export type PageView = 'home' | 'services' | 'catalog' | 'order' | 'contact' | 'admin';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Ready'
  | 'Completed'
  | 'Cancelled';

export type PaymentMethodName =
  | 'Telebirr'
  | 'CBE Birr'
  | 'M-PESA'
  | 'Bank Transfer'
  | 'Other Mobile Banking'
  | 'Cash on Delivery / Pickup';

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  priceEtb: number | null;
  unitLabel: string;
  imageUrl: string;
  featured: boolean;
  active: boolean;
  isA4Sticker?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  sortOrder: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface ServiceItem {
  id: string;
  name: string;
  shortDescription: string;
  details: string;
  imageUrl: string;
  categoryName: string;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface WhyChooseUsItem {
  title: string;
  description: string;
}

export interface ContactInfo {
  phone: string;
  email: string;
  address: string;
  workingHours: string;
}

export interface DeliveryTier {
  label: string;
  maxKm: number;
  feeEtb: number | null;
}

export interface DeliveryConfig {
  pricingMode: 'per_km' | 'tiers';
  baseFeeEtb: number | null;
  perKmFeeEtb: number | null;
  notes: string;
  tiers: DeliveryTier[];
}

export interface PaymentMethodConfig {
  id: string;
  name: PaymentMethodName;
  accountName: string;
  accountNumber: string;
  instructions: string;
  enabled: boolean;
}

export interface SiteSettings {
  heroHeading: string;
  heroIntro: string;
  whyChooseUs: WhyChooseUsItem[];
  contactInfo: ContactInfo;
  deliveryConfig: DeliveryConfig;
  paymentMethods: PaymentMethodConfig[];
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  name: string;
  category: string;
  quantity: number;
  unitPriceEtb: number | null;
  unitLabel?: string;
  imageUrl?: string;
}

export interface OrderAttachment {
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

export interface OrderRecord {
  id?: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  items: Array<{
    productId: string;
    name: string;
    category: string;
    quantity: number;
    unitPriceEtb: number | null;
  }>;
  subtotalEtb: number;
  hasUnpricedItems: boolean;
  fulfillmentType: 'delivery' | 'pickup';
  deliveryDistanceKm: number | null;
  deliveryAddress: string;
  deliveryFeeEtb: number | null;
  totalEtb: number;
  paymentMethod: PaymentMethodName;
  instructions: string;
  attachments: OrderAttachment[];
  status: OrderStatus;
  web3formsSynced: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessageRecord {
  id?: string;
  customerName: string;
  email: string;
  phone: string;
  message: string;
  status: 'New' | 'Reviewed';
  web3formsSynced: boolean;
  createdAt?: unknown;
}
