import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
} from '../data/defaults.ts';
import type {
  Category,
  ContactMessageRecord,
  OrderRecord,
  OrderStatus,
  Product,
  ServiceItem,
  SiteSettings,
} from '../types/index.ts';
import { db, handleFirestoreError, OperationType } from './firebase.ts';

export interface PublicStorefrontData {
  products: Product[];
  categories: Category[];
  services: ServiceItem[];
  siteSettings: SiteSettings;
  isSeeded: boolean;
}

export async function fetchPublicStorefrontData(): Promise<PublicStorefrontData> {
  try {
    const [productsSnap, categoriesSnap, servicesSnap, settingsSnap] = await Promise.all([
      getDocs(query(collection(db, 'products'), limit(100))),
      getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(50))),
      getDocs(query(collection(db, 'services'), orderBy('sortOrder', 'asc'), limit(20))),
      getDoc(doc(db, 'site_settings', 'main')),
    ]);

    const products = productsSnap.empty
      ? DEFAULT_PRODUCTS
      : productsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));

    const categories = categoriesSnap.empty
      ? DEFAULT_CATEGORIES
      : categoriesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }));

    const services = servicesSnap.empty
      ? DEFAULT_SERVICES
      : servicesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceItem, 'id'>) }));

    const siteSettings = settingsSnap.exists()
      ? (settingsSnap.data() as SiteSettings)
      : DEFAULT_SITE_SETTINGS;

    const isSeeded = !productsSnap.empty && !categoriesSnap.empty && !servicesSnap.empty && settingsSnap.exists();

    return { products, categories, services, siteSettings, isSeeded };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'storefront');
  }
}

export async function seedInitialCatalog(): Promise<void> {
  try {
    await Promise.all([
      ...DEFAULT_CATEGORIES.map((cat) =>
        setDoc(doc(db, 'categories', cat.id), {
          name: cat.name,
          description: cat.description,
          sortOrder: cat.sortOrder,
          active: cat.active,
          updatedAt: serverTimestamp(),
        })
      ),
      ...DEFAULT_SERVICES.map((svc) =>
        setDoc(doc(db, 'services', svc.id), {
          name: svc.name,
          shortDescription: svc.shortDescription,
          details: svc.details,
          imageUrl: svc.imageUrl,
          categoryName: svc.categoryName,
          sortOrder: svc.sortOrder,
          updatedAt: serverTimestamp(),
        })
      ),
      ...DEFAULT_PRODUCTS.map((prod) =>
        setDoc(doc(db, 'products', prod.id), {
          name: prod.name,
          category: prod.category,
          description: prod.description,
          priceEtb: prod.priceEtb,
          unitLabel: prod.unitLabel,
          imageUrl: prod.imageUrl,
          featured: prod.featured,
          active: prod.active,
          isA4Sticker: Boolean(prod.isA4Sticker),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      ),
      setDoc(doc(db, 'site_settings', 'main'), {
        ...DEFAULT_SITE_SETTINGS,
        updatedAt: serverTimestamp(),
      }),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedInitialCatalog');
  }
}

export async function createOrderInDb(
  order: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    await setDoc(doc(db, 'orders', orderId), {
      orderNumber: order.orderNumber.slice(0, 32),
      customerName: order.customerName.trim().slice(0, 120),
      customerPhone: order.customerPhone.trim().slice(0, 40),
      customerEmail: order.customerEmail.trim().slice(0, 160),
      items: order.items.slice(0, 50).map((item) => ({
        productId: item.productId.slice(0, 128),
        name: item.name.slice(0, 140),
        category: item.category.slice(0, 64),
        quantity: Math.max(1, Math.min(100000, Math.round(item.quantity))),
        unitPriceEtb: item.unitPriceEtb,
      })),
      subtotalEtb: order.subtotalEtb,
      hasUnpricedItems: order.hasUnpricedItems,
      fulfillmentType: order.fulfillmentType,
      deliveryDistanceKm: order.deliveryDistanceKm,
      deliveryAddress: order.deliveryAddress.trim().slice(0, 300),
      deliveryFeeEtb: order.deliveryFeeEtb,
      totalEtb: order.totalEtb,
      paymentMethod: order.paymentMethod,
      instructions: order.instructions.trim().slice(0, 2000),
      attachments: order.attachments.slice(0, 10).map((att) => ({
        filename: att.filename.slice(0, 255),
        url: att.url.slice(0, 500),
        mimeType: att.mimeType.slice(0, 120),
        sizeBytes: att.sizeBytes,
      })),
      status: 'Pending',
      web3formsSynced: order.web3formsSynced,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function createContactMessageInDb(
  msg: Omit<ContactMessageRecord, 'id' | 'createdAt' | 'status'>
): Promise<string> {
  const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    await setDoc(doc(db, 'contact_messages', msgId), {
      customerName: msg.customerName.trim().slice(0, 120),
      email: msg.email.trim().slice(0, 160),
      phone: msg.phone.trim().slice(0, 40),
      message: msg.message.trim().slice(0, 3000),
      status: 'New',
      web3formsSynced: msg.web3formsSynced,
      createdAt: serverTimestamp(),
    });
    return msgId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contact_messages/${msgId}`);
  }
}

export async function fetchAdminOrders(): Promise<OrderRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchAdminMessages(): Promise<ContactMessageRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc'), limit(100))
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ContactMessageRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contact_messages');
  }
}

export async function updateOrderAdmin(
  orderId: string,
  updates: {
    status: OrderStatus;
    deliveryFeeEtb: number | null;
    totalEtb: number;
    instructions: string;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: updates.status,
      deliveryFeeEtb: updates.deliveryFeeEtb,
      totalEtb: updates.totalEtb,
      instructions: updates.instructions.slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function updateContactMessageStatus(
  messageId: string,
  status: 'New' | 'Reviewed'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'contact_messages', messageId), {
      status,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contact_messages/${messageId}`);
  }
}

export async function saveProductAdmin(product: Product, isNew: boolean): Promise<void> {
  const safeId = product.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  try {
    if (isNew) {
      await setDoc(doc(db, 'products', safeId), {
        name: product.name.trim().slice(0, 120),
        category: product.category.trim().slice(0, 64),
        description: product.description.trim().slice(0, 1000),
        priceEtb: product.priceEtb,
        unitLabel: product.unitLabel.trim().slice(0, 40),
        imageUrl: product.imageUrl.trim().slice(0, 500),
        featured: product.featured,
        active: product.active,
        isA4Sticker: Boolean(product.isA4Sticker),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'products', safeId), {
        name: product.name.trim().slice(0, 120),
        category: product.category.trim().slice(0, 64),
        description: product.description.trim().slice(0, 1000),
        priceEtb: product.priceEtb,
        unitLabel: product.unitLabel.trim().slice(0, 40),
        imageUrl: product.imageUrl.trim().slice(0, 500),
        featured: product.featured,
        active: product.active,
        isA4Sticker: Boolean(product.isA4Sticker),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${safeId}`);
  }
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function saveCategoryAdmin(category: Category): Promise<void> {
  const safeId = category.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  try {
    await setDoc(doc(db, 'categories', safeId), {
      name: category.name.trim().slice(0, 64),
      description: category.description.trim().slice(0, 300),
      sortOrder: category.sortOrder,
      active: category.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${safeId}`);
  }
}

export async function deleteCategoryAdmin(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function saveServiceAdmin(service: ServiceItem): Promise<void> {
  const safeId = service.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  try {
    await setDoc(doc(db, 'services', safeId), {
      name: service.name.trim().slice(0, 80),
      shortDescription: service.shortDescription.trim().slice(0, 400),
      details: service.details.trim().slice(0, 2000),
      imageUrl: service.imageUrl.trim().slice(0, 500),
      categoryName: service.categoryName.trim().slice(0, 64),
      sortOrder: service.sortOrder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `services/${safeId}`);
  }
}

export async function saveSiteSettingsAdmin(settings: SiteSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'site_settings', 'main'), {
      heroHeading: settings.heroHeading.trim().slice(0, 160),
      heroIntro: settings.heroIntro.trim().slice(0, 600),
      whyChooseUs: settings.whyChooseUs.slice(0, 8),
      contactInfo: {
        phone: settings.contactInfo.phone.trim().slice(0, 80),
        email: settings.contactInfo.email.trim().slice(0, 160),
        address: settings.contactInfo.address.trim().slice(0, 240),
        workingHours: settings.contactInfo.workingHours.trim().slice(0, 160),
      },
      deliveryConfig: {
        pricingMode: settings.deliveryConfig.pricingMode,
        baseFeeEtb: settings.deliveryConfig.baseFeeEtb,
        perKmFeeEtb: settings.deliveryConfig.perKmFeeEtb,
        notes: settings.deliveryConfig.notes.trim().slice(0, 400),
        tiers: settings.deliveryConfig.tiers.slice(0, 12),
      },
      paymentMethods: settings.paymentMethods.slice(0, 12),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_settings/main');
  }
}

export async function checkIsAdminUser(uid: string, email: string | null | undefined, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email === 'tuas3154@gmail.com') return true;
  try {
    const adminDoc = await getDoc(doc(db, 'admins', uid));
    return adminDoc.exists();
  } catch {
    return false;
  }
}
