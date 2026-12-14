import type { Category, PaymentMethodConfig, Product, ServiceItem, SiteSettings } from '../types/index.ts';

export const HERO_STUDIO_IMAGE = '/src/assets/images/hero_emoji_studio_1797233417922.jpg';

export const CATEGORY_IMAGES: Record<string, string> = {
  Banners: '/src/assets/images/service_banner_printing_1797233418390.jpg',
  Stickers: '/src/assets/images/service_stickers_a4_1797233418362.jpg',
  Stationery: '/src/assets/images/service_stationery_pack_1797233418189.jpg',
  'Graphic Design': '/src/assets/images/service_graphic_design_1797233418361.jpg',
  'Custom Orders': '/src/assets/images/service_custom_orders_1797233418428.jpg',
};

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'banners',
    name: 'Banners',
    description: 'Large-format indoor and outdoor printed banners for events, storefronts, and promotions.',
    sortOrder: 1,
    active: true,
  },
  {
    id: 'stickers',
    name: 'Stickers',
    description: 'Crisp A4 adhesive sticker sheets and custom-cut label printing.',
    sortOrder: 2,
    active: true,
  },
  {
    id: 'stationery',
    name: 'Stationery',
    description: 'Printed business cards, letterheads, envelopes, notebooks, and office materials.',
    sortOrder: 3,
    active: true,
  },
  {
    id: 'graphic_design',
    name: 'Graphic Design',
    description: 'Logo creation, visual branding, print layouts, and promotional artwork.',
    sortOrder: 4,
    active: true,
  },
  {
    id: 'custom_orders',
    name: 'Custom Orders',
    description: 'Tailored advertising and print jobs built to your exact dimensions and specifications.',
    sortOrder: 5,
    active: true,
  },
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'banner_printing',
    name: 'Banner Printing',
    shortDescription: 'Vibrant wide-format vinyl banners, roll-up displays, and event signage printed with sharp color accuracy.',
    details: 'Suitable for businesses, organizations, events, and storefronts. Upload your print-ready artwork (image or PDF) or request layout support when ordering.',
    imageUrl: CATEGORY_IMAGES['Banners'],
    categoryName: 'Banners',
    sortOrder: 1,
  },
  {
    id: 'stickers',
    name: 'Stickers',
    shortDescription: 'High-clarity A4 sticker sheets and custom product labels designed for packaging, laptops, and branding.',
    details: 'Standard A4 sticker sheets are priced at 70 ETB per sheet. Ideal for students, individuals, startups, and commercial product labeling.',
    imageUrl: CATEGORY_IMAGES['Stickers'],
    categoryName: 'Stickers',
    sortOrder: 2,
  },
  {
    id: 'stationery',
    name: 'Stationery',
    shortDescription: 'Cohesive printed stationery including business cards, letterheads, branded envelopes, and notebooks.',
    details: 'Designed and printed for organizations, offices, students, and growing businesses seeking consistent physical presentation.',
    imageUrl: CATEGORY_IMAGES['Stationery'],
    categoryName: 'Stationery',
    sortOrder: 3,
  },
  {
    id: 'graphic_design',
    name: 'Graphic Design',
    shortDescription: 'Original visual design for logos, posters, flyers, social campaigns, and print-ready advertising layouts.',
    details: 'From concept sketches to finalized print files, our design service turns your ideas into clear, memorable visual communication.',
    imageUrl: CATEGORY_IMAGES['Graphic Design'],
    categoryName: 'Graphic Design',
    sortOrder: 4,
  },
  {
    id: 'custom_orders',
    name: 'Custom Orders',
    shortDescription: 'Bespoke print runs, custom dimensions, bundled campaigns, and specialized advertising requests.',
    details: 'Have a specific project in mind? Upload your reference images or PDF briefs and specify quantities, materials, and instructions.',
    imageUrl: CATEGORY_IMAGES['Custom Orders'],
    categoryName: 'Custom Orders',
    sortOrder: 5,
  },
];

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'a4_stickers',
    name: 'A4 Stickers',
    category: 'Stickers',
    description: 'Full-color A4 adhesive sticker sheet printed with crisp detail. Upload your artwork or request custom layout preparation.',
    priceEtb: 70,
    unitLabel: 'per A4 sheet',
    imageUrl: CATEGORY_IMAGES['Stickers'],
    featured: true,
    active: true,
    isA4Sticker: true,
  },
  {
    id: 'custom_vinyl_banner',
    name: 'Banner Printing Order',
    category: 'Banners',
    description: 'Custom-sized banner print for storefronts, events, and promotions. Final price depends on dimensions and finishing.',
    priceEtb: null,
    unitLabel: 'per banner',
    imageUrl: CATEGORY_IMAGES['Banners'],
    featured: true,
    active: true,
  },
  {
    id: 'branded_stationery_set',
    name: 'Stationery Printing Pack',
    category: 'Stationery',
    description: 'Business cards, letterheads, envelopes, or branded office stationery prepared to your exact quantity.',
    priceEtb: null,
    unitLabel: 'per pack',
    imageUrl: CATEGORY_IMAGES['Stationery'],
    featured: true,
    active: true,
  },
  {
    id: 'graphic_design_service',
    name: 'Graphic Design Package',
    category: 'Graphic Design',
    description: 'Custom visual design for logos, banners, flyers, and brand materials tailored to your brief.',
    priceEtb: null,
    unitLabel: 'per project',
    imageUrl: CATEGORY_IMAGES['Graphic Design'],
    featured: true,
    active: true,
  },
  {
    id: 'bespoke_custom_order',
    name: 'Custom Print & Advertising Order',
    category: 'Custom Orders',
    description: 'Flexible custom order for specialized print formats, multi-item bundles, or organization campaigns.',
    priceEtb: null,
    unitLabel: 'per order',
    imageUrl: CATEGORY_IMAGES['Custom Orders'],
    featured: false,
    active: true,
  },
];

export const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    id: 'telebirr',
    name: 'Telebirr',
    accountName: '',
    accountNumber: '',
    instructions: 'Send your order payment via Telebirr once your order details are confirmed. Account details can be updated by the administrator.',
    enabled: true,
  },
  {
    id: 'cbe_birr',
    name: 'CBE Birr',
    accountName: '',
    accountNumber: '',
    instructions: 'Pay via CBE Birr using the merchant/account details provided by the administrator.',
    enabled: true,
  },
  {
    id: 'mpesa',
    name: 'M-PESA',
    accountName: '',
    accountNumber: '',
    instructions: 'Pay via M-PESA mobile transfer using the details configured by the administrator.',
    enabled: true,
  },
  {
    id: 'bank_transfer',
    name: 'Bank Transfer',
    accountName: '',
    accountNumber: '',
    instructions: 'Direct bank transfer details are managed by the administrator and verified manually upon receipt.',
    enabled: true,
  },
  {
    id: 'other_mobile_banking',
    name: 'Other Mobile Banking',
    accountName: '',
    accountNumber: '',
    instructions: 'Use an alternative Ethiopian mobile banking app as coordinated with EMOJI ADVERTISING.',
    enabled: true,
  },
  {
    id: 'cash_on_delivery_pickup',
    name: 'Cash on Delivery / Pickup',
    accountName: 'EMOJI ADVERTISING',
    accountNumber: '',
    instructions: 'Pay in cash in ETB when collecting your order at pickup or upon delivery.',
    enabled: true,
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  heroHeading: 'Your Ideas, Our Creativity.',
  heroIntro:
    'EMOJI ADVERTISING delivers modern advertising, banner printing, A4 stickers, stationery, and graphic design for individuals, students, organizations, and businesses.',
  whyChooseUs: [
    {
      title: 'Creative Design & Print Under One Roof',
      description: 'Move smoothly from graphic design concepts to crisp banner printing, stickers, and branded stationery.',
    },
    {
      title: 'Built for Every Customer',
      description: 'Serving individuals, students, organizations, and growing businesses with flexible single-sheet or bulk orders.',
    },
    {
      title: 'Direct Artwork & PDF Upload',
      description: 'Attach images or print-ready PDF files directly with your order instructions for clear production handoff.',
    },
    {
      title: 'Transparent ETB Ordering',
      description: 'Clear pricing in Ethiopian Birr (ETB) with flexible pickup or admin-configured distance-based delivery.',
    },
  ],
  contactInfo: {
    phone: '',
    email: '',
    address: '',
    workingHours: '',
  },
  deliveryConfig: {
    pricingMode: 'per_km',
    baseFeeEtb: null,
    perKmFeeEtb: null,
    notes: 'Delivery fee is calculated by distance based on administrator configuration. Pickup is free.',
    tiers: [
      { label: 'Short Distance (0 - 5 km)', maxKm: 5, feeEtb: null },
      { label: 'Medium Distance (5 - 15 km)', maxKm: 15, feeEtb: null },
      { label: 'Extended Distance (15+ km)', maxKm: 50, feeEtb: null },
    ],
  },
  paymentMethods: DEFAULT_PAYMENT_METHODS,
};

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Ready',
  'Completed',
  'Cancelled',
] as const;

export function calculateDeliveryFee(
  fulfillmentType: 'delivery' | 'pickup',
  distanceKm: number | null,
  deliveryConfig: SiteSettings['deliveryConfig']
): { feeEtb: number | null; label: string } {
  if (fulfillmentType === 'pickup') {
    return { feeEtb: 0, label: '0 ETB (Pickup)' };
  }

  if (distanceKm === null || Number.isNaN(distanceKm) || distanceKm < 0) {
    return { feeEtb: null, label: 'Enter delivery distance (km) to calculate' };
  }

  if (deliveryConfig.pricingMode === 'tiers') {
    const sortedTiers = [...deliveryConfig.tiers].sort((a, b) => a.maxKm - b.maxKm);
    const matched = sortedTiers.find((t) => distanceKm <= t.maxKm) ?? sortedTiers[sortedTiers.length - 1];
    if (!matched || matched.feeEtb === null) {
      return { feeEtb: null, label: 'Delivery fee confirmed by administrator' };
    }
    return { feeEtb: matched.feeEtb, label: `${matched.feeEtb.toLocaleString()} ETB (${matched.label})` };
  }

  const base = deliveryConfig.baseFeeEtb;
  const perKm = deliveryConfig.perKmFeeEtb;
  if (base === null && perKm === null) {
    return { feeEtb: null, label: 'Delivery fee confirmed by administrator' };
  }

  const computed = Math.round((base ?? 0) + distanceKm * (perKm ?? 0));
  return { feeEtb: computed, label: `${computed.toLocaleString()} ETB (${distanceKm} km)` };
}
