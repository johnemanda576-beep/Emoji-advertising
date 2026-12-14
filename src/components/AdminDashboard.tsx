import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Edit3,
  ExternalLink,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import { CATEGORY_IMAGES, ORDER_STATUSES } from '../data/defaults.ts';
import { auth, logOut, signInWithGoogle } from '../lib/firebase.ts';
import {
  checkIsAdminUser,
  deleteCategoryAdmin,
  deleteProductAdmin,
  fetchAdminMessages,
  fetchAdminOrders,
  saveCategoryAdmin,
  saveProductAdmin,
  saveServiceAdmin,
  saveSiteSettingsAdmin,
  seedInitialCatalog,
  updateContactMessageStatus,
  updateOrderAdmin,
} from '../lib/storefrontDb.ts';
import { uploadOrderFiles } from '../lib/web3forms.ts';
import type {
  Category,
  ContactMessageRecord,
  OrderRecord,
  OrderStatus,
  Product,
  ServiceItem,
  SiteSettings,
} from '../types/index.ts';
import { SafeImage } from './SafeImage.tsx';

interface AdminDashboardProps {
  products: Product[];
  categories: Category[];
  services: ServiceItem[];
  siteSettings: SiteSettings;
  isSeeded: boolean;
  onRefreshStorefront: () => Promise<void>;
}

type AdminTab = 'orders' | 'products' | 'categories' | 'delivery' | 'payments' | 'content' | 'messages';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  products,
  categories,
  services,
  siteSettings,
  isSeeded,
  onRefreshStorefront,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Product editor state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [uploadingProductImg, setUploadingProductImg] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Category editor state
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);

  // Service editor state
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [savingService, setSavingService] = useState(false);

  // Site settings draft
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Order editing drafts keyed by orderId
  const [orderEdits, setOrderEdits] = useState<
    Record<string, { status: OrderStatus; deliveryFeeEtb: string; totalEtb: string; instructions: string }>
  >({});
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);

  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setCheckingAdmin(true);
        const ok = await checkIsAdminUser(
          nextUser.uid,
          nextUser.email,
          nextUser.emailVerified
        );
        setIsAdmin(ok);
        setCheckingAdmin(false);
      } else {
        setIsAdmin(false);
      }
    });
    return unsub;
  }, []);

  const loadAdminRecords = async () => {
    setLoadingAdminData(true);
    try {
      const [fetchedOrders, fetchedMessages] = await Promise.all([
        fetchAdminOrders(),
        fetchAdminMessages(),
      ]);
      setOrders(fetchedOrders);
      setMessages(fetchedMessages);

      const drafts: typeof orderEdits = {};
      for (const ord of fetchedOrders) {
        if (ord.id) {
          drafts[ord.id] = {
            status: ord.status,
            deliveryFeeEtb: ord.deliveryFeeEtb !== null ? String(ord.deliveryFeeEtb) : '',
            totalEtb: String(ord.totalEtb),
            instructions: ord.instructions || '',
          };
        }
      }
      setOrderEdits(drafts);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load admin records.',
      });
    } finally {
      setLoadingAdminData(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAdminRecords();
    }
  }, [isAdmin]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSeedDatabase = async () => {
    try {
      await seedInitialCatalog();
      await onRefreshStorefront();
      showToast('success', 'Default catalog, services, A4 Stickers (70 ETB), and settings initialized in Firestore.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to initialize catalog.');
    }
  };

  const handleSaveOrder = async (orderId: string) => {
    const draft = orderEdits[orderId];
    if (!draft) return;
    setSavingOrderId(orderId);
    try {
      await updateOrderAdmin(orderId, {
        status: draft.status,
        deliveryFeeEtb: draft.deliveryFeeEtb.trim() === '' ? null : Number(draft.deliveryFeeEtb),
        totalEtb: Number(draft.totalEtb) || 0,
        instructions: draft.instructions,
      });
      await loadAdminRecords();
      showToast('success', 'Order updated successfully.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update order.');
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadingProductImg(true);
    try {
      const uploaded = await uploadOrderFiles([file]);
      if (uploaded[0]) {
        setEditingProduct({ ...editingProduct, imageUrl: uploaded[0].url });
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingProductImg(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingProduct(true);
    try {
      await saveProductAdmin(editingProduct, isNewProduct);
      await onRefreshStorefront();
      setEditingProduct(null);
      showToast('success', 'Product saved successfully.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId: string, name: string) => {
    try {
      await deleteProductAdmin(productId);
      await onRefreshStorefront();
      showToast('success', `Deleted product "${name}".`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    setSavingCategory(true);
    try {
      await saveCategoryAdmin(editingCategory);
      await onRefreshStorefront();
      setEditingCategory(null);
      showToast('success', 'Category saved successfully.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (catId: string, name: string) => {
    try {
      await deleteCategoryAdmin(catId);
      await onRefreshStorefront();
      showToast('success', `Deleted category "${name}".`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete category.');
    }
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    setSavingService(true);
    try {
      await saveServiceAdmin(editingService);
      await onRefreshStorefront();
      setEditingService(null);
      showToast('success', 'Service updated successfully.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save service.');
    } finally {
      setSavingService(false);
    }
  };

  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingSettings(true);
    try {
      await saveSiteSettingsAdmin(settingsDraft);
      await onRefreshStorefront();
      showToast('success', 'Settings saved and published to storefront.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  if (!authReady || checkingAdmin) {
    return (
      <section className="py-20 bg-slate-50 dark:bg-slate-950 min-h-[70vh] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Verifying administrator session...</span>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="py-20 bg-slate-50 dark:bg-slate-950 min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-5">
          <div className="h-12 w-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 mx-auto flex items-center justify-center">
            <Shield className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Administrator Dashboard
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Sign in with your authorized Google account to manage products, ETB prices, orders, delivery fees, payment details, and site content.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In with Google</span>
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="py-20 bg-slate-50 dark:bg-slate-950 min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-5">
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
          <div className="space-y-2">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Administrator Access Required
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Signed in as <span className="font-mono text-xs">{user.email}</span>, which is not authorized for the EMOJI ADVERTISING admin workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logOut()}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>
    );
  }

  const filteredOrders =
    statusFilter === 'All'
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  return (
    <section className="py-10 lg:py-12 bg-slate-50 dark:bg-slate-950 min-h-[80vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Admin Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              Protected Workspace · {user.email}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
              EMOJI ADVERTISING Admin Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isSeeded && (
              <button
                type="button"
                onClick={handleSeedDatabase}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Initialize Default Catalog in DB</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadAdminRecords()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void logOut()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {banner && (
          <div
            className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-3 ${
              banner.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {banner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl w-fit border border-slate-200 dark:border-slate-800">
          {(
            [
              { id: 'orders', label: `Orders (${orders.length})` },
              { id: 'products', label: `Products (${products.length})` },
              { id: 'categories', label: `Categories (${categories.length})` },
              { id: 'delivery', label: 'Delivery Fees' },
              { id: 'payments', label: 'Payment Details' },
              { id: 'content', label: 'Website Content' },
              { id: 'messages', label: `Messages (${messages.length})` },
            ] as Array<{ id: AdminTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {['All', ...ORDER_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      statusFilter === st
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                No customer orders found for this filter.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((ord) => {
                  const oid = ord.id || ord.orderNumber;
                  const draft = orderEdits[oid] || {
                    status: ord.status,
                    deliveryFeeEtb: ord.deliveryFeeEtb !== null ? String(ord.deliveryFeeEtb) : '',
                    totalEtb: String(ord.totalEtb),
                    instructions: ord.instructions || '',
                  };

                  return (
                    <div
                      key={oid}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                        <div>
                          <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                            {ord.orderNumber}
                          </p>
                          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                            {ord.customerName} · {ord.customerPhone}
                          </h3>
                          {ord.customerEmail && (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {ord.customerEmail}
                            </p>
                          )}
                        </div>
                        <div className="text-left sm:text-right text-xs space-y-1">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            Status: {ord.status}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">
                            Payment: {ord.paymentMethod} ·{' '}
                            {ord.fulfillmentType === 'delivery'
                              ? `Delivery (${ord.deliveryDistanceKm ?? '?'} km)`
                              : 'Pickup'}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-7 space-y-3 text-xs">
                          <div>
                            <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                              Ordered Items
                            </p>
                            <div className="space-y-1">
                              {ord.items.map((item, idx) => (
                                <div
                                  key={`${item.productId}-${idx}`}
                                  className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800"
                                >
                                  <span className="text-slate-800 dark:text-slate-200">
                                    {item.name} ({item.category}) × {item.quantity}
                                  </span>
                                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                                    {item.unitPriceEtb !== null
                                      ? `${(item.unitPriceEtb * item.quantity).toLocaleString()} ETB`
                                      : 'Quote'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {ord.fulfillmentType === 'delivery' && ord.deliveryAddress && (
                            <p className="text-slate-600 dark:text-slate-300">
                              <span className="font-semibold">Delivery Address:</span>{' '}
                              {ord.deliveryAddress}
                            </p>
                          )}

                          {ord.attachments && ord.attachments.length > 0 && (
                            <div>
                              <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                Uploaded Files ({ord.attachments.length})
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {ord.attachments.map((att, idx) => (
                                  <a
                                    key={`${att.url}-${idx}`}
                                    href={att.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50"
                                  >
                                    <span>{att.filename}</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="lg:col-span-5 space-y-3 bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                Status
                              </label>
                              <select
                                value={draft.status}
                                onChange={(e) =>
                                  setOrderEdits((prev) => ({
                                    ...prev,
                                    [oid]: { ...draft, status: e.target.value as OrderStatus },
                                  }))
                                }
                                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                              >
                                {ORDER_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                Delivery Fee (ETB)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={draft.deliveryFeeEtb}
                                onChange={(e) =>
                                  setOrderEdits((prev) => ({
                                    ...prev,
                                    [oid]: { ...draft, deliveryFeeEtb: e.target.value },
                                  }))
                                }
                                placeholder="Quote"
                                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                Total (ETB)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={draft.totalEtb}
                                onChange={(e) =>
                                  setOrderEdits((prev) => ({
                                    ...prev,
                                    [oid]: { ...draft, totalEtb: e.target.value },
                                  }))
                                }
                                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Instructions / Notes
                            </label>
                            <textarea
                              rows={2}
                              value={draft.instructions}
                              onChange={(e) =>
                                setOrderEdits((prev) => ({
                                  ...prev,
                                  [oid]: { ...draft, instructions: e.target.value },
                                }))
                              }
                              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            />
                          </div>

                          <button
                            type="button"
                            disabled={savingOrderId === oid}
                            onClick={() => void handleSaveOrder(oid)}
                            className="w-full inline-flex items-center justify-center gap-1.5 h-9 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                          >
                            {savingOrderId === oid ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                            <span>Save Order Changes</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PRODUCTS */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Manage products, ETB pricing, and images. A4 Stickers default to 70 ETB.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsNewProduct(true);
                  setEditingProduct({
                    id: `prod_${Date.now()}`,
                    name: '',
                    category: categories[0]?.name || 'Stickers',
                    description: '',
                    priceEtb: null,
                    unitLabel: 'per item',
                    imageUrl: CATEGORY_IMAGES['Stickers'],
                    featured: false,
                    active: true,
                  });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>

            {editingProduct && (
              <form
                onSubmit={handleSaveProduct}
                className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 rounded-2xl p-6 space-y-4"
              >
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {isNewProduct ? 'Add New Product' : `Edit Product: ${editingProduct.name}`}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingProduct.name}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, name: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Category *
                    </label>
                    <select
                      value={editingProduct.category}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, category: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Price in ETB (leave blank for Quote)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={editingProduct.priceEtb === null ? '' : editingProduct.priceEtb}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          priceEtb: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="Custom Quote"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Unit Label
                    </label>
                    <input
                      type="text"
                      value={editingProduct.unitLabel}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, unitLabel: e.target.value })
                      }
                      placeholder="e.g. per A4 sheet"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Product Image URL or Upload
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editingProduct.imageUrl}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, imageUrl: e.target.value })
                        }
                        className="flex-1 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                      />
                      <label className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap">
                        {uploadingProductImg ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProductImageUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={editingProduct.description}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, description: e.target.value })
                    }
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-6">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={editingProduct.featured}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, featured: e.target.checked })
                      }
                      className="accent-blue-600"
                    />
                    <span>Featured on Home Page</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={editingProduct.active}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, active: e.target.checked })
                      }
                      className="accent-blue-600"
                    />
                    <span>Visible in Catalog</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingProduct}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                  >
                    {savingProduct && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Product</span>
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {products.map((prod) => (
                <div
                  key={prod.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800">
                    <SafeImage
                      src={prod.imageUrl}
                      alt={prod.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {prod.category} · {prod.active ? 'Active' : 'Hidden'}
                      </p>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {prod.name}
                      </h3>
                      <p className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400">
                        {prod.priceEtb !== null
                          ? `${prod.priceEtb.toLocaleString()} ETB`
                          : 'Custom Quote'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewProduct(false);
                          setEditingProduct(prod);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProduct(prod.id, prod.name)}
                        className="inline-flex items-center justify-center p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        aria-label={`Delete ${prod.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Manage product catalog categories and display order.
              </p>
              <button
                type="button"
                onClick={() =>
                  setEditingCategory({
                    id: `cat_${Date.now()}`,
                    name: '',
                    description: '',
                    sortOrder: categories.length + 1,
                    active: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Add Category</span>
              </button>
            </div>

            {editingCategory && (
              <form
                onSubmit={handleSaveCategory}
                className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 rounded-2xl p-6 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                      Category Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingCategory.name}
                      onChange={(e) =>
                        setEditingCategory({ ...editingCategory, name: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingCategory.sortOrder}
                      onChange={(e) =>
                        setEditingCategory({
                          ...editingCategory,
                          sortOrder: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={editingCategory.active}
                        onChange={(e) =>
                          setEditingCategory({ ...editingCategory, active: e.target.checked })
                        }
                        className="accent-blue-600"
                      />
                      <span>Active</span>
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Description
                  </label>
                  <input
                    type="text"
                    value={editingCategory.description}
                    onChange={(e) =>
                      setEditingCategory({ ...editingCategory, description: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingCategory(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingCategory}
                    className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                  >
                    Save Category
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-slate-900 dark:text-white">
                      {cat.name}
                    </h3>
                    <span className="font-mono text-xs text-slate-500">#{cat.sortOrder}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{cat.description}</p>
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingCategory(cat)}
                      className="flex-1 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCategory(cat.id, cat.name)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: DELIVERY FEES */}
        {activeTab === 'delivery' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 max-w-3xl"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Distance-Based Delivery Fee Configuration (ETB)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Configure per-kilometer pricing or distance tiers. Leave values blank if delivery fees are quoted manually per order.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Pricing Mode
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSettingsDraft({
                      ...settingsDraft,
                      deliveryConfig: { ...settingsDraft.deliveryConfig, pricingMode: 'per_km' },
                    })
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border ${
                    settingsDraft.deliveryConfig.pricingMode === 'per_km'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Base Fee + Per-km Rate
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSettingsDraft({
                      ...settingsDraft,
                      deliveryConfig: { ...settingsDraft.deliveryConfig, pricingMode: 'tiers' },
                    })
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border ${
                    settingsDraft.deliveryConfig.pricingMode === 'tiers'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Distance Tiers
                </button>
              </div>
            </div>

            {settingsDraft.deliveryConfig.pricingMode === 'per_km' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Base Delivery Fee (ETB)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsDraft.deliveryConfig.baseFeeEtb ?? ''}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        deliveryConfig: {
                          ...settingsDraft.deliveryConfig,
                          baseFeeEtb: e.target.value === '' ? null : Number(e.target.value),
                        },
                      })
                    }
                    placeholder="Admin configurable"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Per-Kilometer Fee (ETB / km)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsDraft.deliveryConfig.perKmFeeEtb ?? ''}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        deliveryConfig: {
                          ...settingsDraft.deliveryConfig,
                          perKmFeeEtb: e.target.value === '' ? null : Number(e.target.value),
                        },
                      })
                    }
                    placeholder="Admin configurable"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {settingsDraft.deliveryConfig.tiers.map((tier, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={tier.label}
                      onChange={(e) => {
                        const next = [...settingsDraft.deliveryConfig.tiers];
                        next[idx] = { ...tier, label: e.target.value };
                        setSettingsDraft({
                          ...settingsDraft,
                          deliveryConfig: { ...settingsDraft.deliveryConfig, tiers: next },
                        });
                      }}
                      placeholder="Tier label"
                      className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={tier.maxKm}
                      onChange={(e) => {
                        const next = [...settingsDraft.deliveryConfig.tiers];
                        next[idx] = { ...tier, maxKm: Number(e.target.value) || 0 };
                        setSettingsDraft({
                          ...settingsDraft,
                          deliveryConfig: { ...settingsDraft.deliveryConfig, tiers: next },
                        });
                      }}
                      placeholder="Max km"
                      className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                    />
                    <input
                      type="number"
                      min={0}
                      value={tier.feeEtb ?? ''}
                      onChange={(e) => {
                        const next = [...settingsDraft.deliveryConfig.tiers];
                        next[idx] = {
                          ...tier,
                          feeEtb: e.target.value === '' ? null : Number(e.target.value),
                        };
                        setSettingsDraft({
                          ...settingsDraft,
                          deliveryConfig: { ...settingsDraft.deliveryConfig, tiers: next },
                        });
                      }}
                      placeholder="Fee (ETB)"
                      className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                Delivery Policy Note
              </label>
              <textarea
                rows={2}
                value={settingsDraft.deliveryConfig.notes}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    deliveryConfig: { ...settingsDraft.deliveryConfig, notes: e.target.value },
                  })
                }
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Delivery Configuration</span>
            </button>
          </form>
        )}

        {/* TAB 5: PAYMENT DETAILS */}
        {activeTab === 'payments' && (
          <form onSubmit={handleSaveSettings} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {settingsDraft.paymentMethods.map((method, idx) => (
                <div
                  key={method.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {method.name}
                    </h3>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={method.enabled}
                        onChange={(e) => {
                          const next = [...settingsDraft.paymentMethods];
                          next[idx] = { ...method, enabled: e.target.checked };
                          setSettingsDraft({ ...settingsDraft, paymentMethods: next });
                        }}
                        className="accent-blue-600"
                      />
                      <span>Enabled</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Account Name / Holder
                    </label>
                    <input
                      type="text"
                      value={method.accountName}
                      onChange={(e) => {
                        const next = [...settingsDraft.paymentMethods];
                        next[idx] = { ...method, accountName: e.target.value };
                        setSettingsDraft({ ...settingsDraft, paymentMethods: next });
                      }}
                      placeholder="Account holder name"
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Account / Phone / Merchant Number
                    </label>
                    <input
                      type="text"
                      value={method.accountNumber}
                      onChange={(e) => {
                        const next = [...settingsDraft.paymentMethods];
                        next[idx] = { ...method, accountNumber: e.target.value };
                        setSettingsDraft({ ...settingsDraft, paymentMethods: next });
                      }}
                      placeholder="Enter real number when ready"
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Customer Instructions
                    </label>
                    <textarea
                      rows={2}
                      value={method.instructions}
                      onChange={(e) => {
                        const next = [...settingsDraft.paymentMethods];
                        next[idx] = { ...method, instructions: e.target.value };
                        setSettingsDraft({ ...settingsDraft, paymentMethods: next });
                      }}
                      className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save All Payment Details</span>
            </button>
          </form>
        )}

        {/* TAB 6: WEBSITE CONTENT & SERVICES */}
        {activeTab === 'content' && (
          <div className="space-y-8">
            <form
              onSubmit={handleSaveSettings}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5"
            >
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Hero & Contact Content
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Hero Heading</label>
                  <input
                    type="text"
                    value={settingsDraft.heroHeading}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, heroHeading: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={settingsDraft.contactInfo.phone}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        contactInfo: { ...settingsDraft.contactInfo, phone: e.target.value },
                      })
                    }
                    placeholder="Enter business phone"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Contact Email</label>
                  <input
                    type="text"
                    value={settingsDraft.contactInfo.email}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        contactInfo: { ...settingsDraft.contactInfo, email: e.target.value },
                      })
                    }
                    placeholder="Enter business email"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Business Address</label>
                  <input
                    type="text"
                    value={settingsDraft.contactInfo.address}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        contactInfo: { ...settingsDraft.contactInfo, address: e.target.value },
                      })
                    }
                    placeholder="Enter physical address"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Working Hours</label>
                  <input
                    type="text"
                    value={settingsDraft.contactInfo.workingHours}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        contactInfo: { ...settingsDraft.contactInfo, workingHours: e.target.value },
                      })
                    }
                    placeholder="e.g. Mon - Sat, 8:30 AM - 6:00 PM"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Hero Introduction</label>
                <textarea
                  rows={3}
                  value={settingsDraft.heroIntro}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroIntro: e.target.value })
                  }
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Save Website Content</span>
              </button>
            </form>

            {/* Service Descriptions Editor */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Edit Core Service Descriptions
              </h2>

              {editingService && (
                <form
                  onSubmit={handleSaveService}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-blue-200 dark:border-blue-800 space-y-3"
                >
                  <p className="text-sm font-bold">{editingService.name}</p>
                  <input
                    type="text"
                    value={editingService.shortDescription}
                    onChange={(e) =>
                      setEditingService({ ...editingService, shortDescription: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <textarea
                    rows={3}
                    value={editingService.details}
                    onChange={(e) =>
                      setEditingService({ ...editingService, details: e.target.value })
                    }
                    className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingService(null)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingService}
                      className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                    >
                      Save Service
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {services.map((svc) => (
                  <div
                    key={svc.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                        {svc.name}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {svc.shortDescription}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingService(svc)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold shrink-0"
                    >
                      Edit
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: CONTACT MESSAGES */}
        {activeTab === 'messages' && (
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500">
                No contact inquiries received yet.
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {msg.status} · {msg.email} {msg.phone ? `· ${msg.phone}` : ''}
                    </p>
                    <h3 className="font-display font-bold text-slate-900 dark:text-white">
                      {msg.customerName}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{msg.message}</p>
                  </div>
                  {msg.id && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateContactMessageStatus(
                          msg.id!,
                          msg.status === 'New' ? 'Reviewed' : 'New'
                        );
                        await loadAdminRecords();
                      }}
                      className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold shrink-0 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {msg.status === 'New' ? 'Mark Reviewed' : 'Reopen'}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </section>
  );
};
