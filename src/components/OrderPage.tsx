import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Minus,
  Paperclip,
  Plus,
  Trash2,
  Truck,
  Upload,
} from 'lucide-react';
import { calculateDeliveryFee } from '../data/defaults.ts';
import { createOrderInDb } from '../lib/storefrontDb.ts';
import { submitOrderViaWeb3Forms, uploadOrderFiles } from '../lib/web3forms.ts';
import type {
  CartItem,
  OrderAttachment,
  OrderRecord,
  PaymentMethodName,
  Product,
  ServiceItem,
  SiteSettings,
} from '../types/index.ts';

interface OrderPageProps {
  products: Product[];
  services: ServiceItem[];
  settings: SiteSettings;
  cartItems: CartItem[];
  onUpdateCartQty: (productId: string, quantity: number) => void;
  onRemoveCartItem: (productId: string) => void;
  onAddProductToCart: (product: Product, quantity: number) => void;
  onClearCart: () => void;
}

export const OrderPage: React.FC<OrderPageProps> = ({
  products,
  services,
  settings,
  cartItems,
  onUpdateCartQty,
  onRemoveCartItem,
  onAddProductToCart,
  onClearCart,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [fulfillmentType, setFulfillmentType] = useState<'pickup' | 'delivery'>('pickup');
  const [deliveryDistanceKm, setDeliveryDistanceKm] = useState<string>('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethodName>(
    settings.paymentMethods.find((m) => m.enabled)?.name || 'Telebirr'
  );
  const [instructions, setInstructions] = useState('');
  const [attachments, setAttachments] = useState<OrderAttachment[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<{
    order: Omit<OrderRecord, 'createdAt' | 'updatedAt'>;
    web3Message: string;
    web3Sent: boolean;
  } | null>(null);
  const [quickSelectProductId, setQuickSelectProductId] = useState<string>(
    products[0]?.id || ''
  );

  const enabledPayments = useMemo(
    () => settings.paymentMethods.filter((m) => m.enabled),
    [settings.paymentMethods]
  );

  const activePaymentConfig = useMemo(
    () => enabledPayments.find((m) => m.name === selectedPayment) || enabledPayments[0],
    [enabledPayments, selectedPayment]
  );

  const subtotalEtb = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + (item.unitPriceEtb !== null ? item.unitPriceEtb * item.quantity : 0),
        0
      ),
    [cartItems]
  );

  const hasUnpricedItems = useMemo(
    () => cartItems.some((item) => item.unitPriceEtb === null),
    [cartItems]
  );

  const parsedDistanceKm =
    fulfillmentType === 'delivery' && deliveryDistanceKm.trim() !== ''
      ? Number(deliveryDistanceKm)
      : null;

  const deliveryCalculation = useMemo(
    () => calculateDeliveryFee(fulfillmentType, parsedDistanceKm, settings.deliveryConfig),
    [fulfillmentType, parsedDistanceKm, settings.deliveryConfig]
  );

  const totalEtb = subtotalEtb + (deliveryCalculation.feeEtb ?? 0);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    if (attachments.length + files.length > 10) {
      setUploadError('Maximum 10 files per order.');
      return;
    }

    setUploadError(null);
    setUploadingFiles(true);
    try {
      const uploaded = await uploadOrderFiles(files);
      setAttachments((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploadingFiles(false);
      e.target.value = '';
    }
  };

  const handleQuickAddService = (service: ServiceItem) => {
    const matchingProduct = products.find(
      (p) => p.active && p.category.toLowerCase() === service.categoryName.toLowerCase()
    );
    if (matchingProduct) {
      onAddProductToCart(matchingProduct, 1);
    } else {
      onAddProductToCart(
        {
          id: `svc_${service.id}`,
          name: service.name,
          category: service.categoryName,
          description: service.shortDescription,
          priceEtb: null,
          unitLabel: 'per service',
          imageUrl: service.imageUrl,
          featured: false,
          active: true,
        },
        1
      );
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    if (cartItems.length === 0) {
      setSubmitError('Please add at least one product or service to your order.');
      return;
    }
    if (!customerName.trim()) {
      setSubmitError('Please enter your full name.');
      return;
    }
    if (!customerPhone.trim() || customerPhone.trim().length < 5) {
      setSubmitError('Please enter a valid phone number.');
      return;
    }
    if (fulfillmentType === 'delivery' && !deliveryAddress.trim()) {
      setSubmitError('Please enter your delivery address or location details.');
      return;
    }
    if (
      fulfillmentType === 'delivery' &&
      (parsedDistanceKm === null || Number.isNaN(parsedDistanceKm) || parsedDistanceKm < 0)
    ) {
      setSubmitError('Please enter an estimated delivery distance in kilometers.');
      return;
    }

    setSubmitting(true);
    try {
      const orderNumber = `EA-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`;

      const orderPayload: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'> = {
        orderNumber,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        items: cartItems.map((c) => ({
          productId: c.productId,
          name: c.name,
          category: c.category,
          quantity: c.quantity,
          unitPriceEtb: c.unitPriceEtb,
        })),
        subtotalEtb,
        hasUnpricedItems,
        fulfillmentType,
        deliveryDistanceKm: fulfillmentType === 'delivery' ? parsedDistanceKm : null,
        deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress.trim() : '',
        deliveryFeeEtb: deliveryCalculation.feeEtb,
        totalEtb,
        paymentMethod: selectedPayment,
        instructions: instructions.trim(),
        attachments,
        status: 'Pending',
        web3formsSynced: false,
      };

      let web3Sent = false;
      let web3Message = '';
      try {
        const res = await submitOrderViaWeb3Forms(orderPayload, window.location.origin);
        web3Sent = res.sent;
        web3Message = res.message;
      } catch (web3Err) {
        web3Message =
          web3Err instanceof Error ? web3Err.message : 'Web3Forms notification skipped.';
      }

      orderPayload.web3formsSynced = web3Sent;
      await createOrderInDb(orderPayload);

      setCompletedOrder({
        order: orderPayload,
        web3Message,
        web3Sent,
      });
      onClearCart();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit your order. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    const { order, web3Sent, web3Message } = completedOrder;
    return (
      <section className="py-12 lg:py-16 bg-slate-50 dark:bg-slate-950 min-h-[70vh]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Order Received · Status: {order.status}
                </p>
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  Order {order.orderNumber} Confirmed
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                  Thank you, {order.customerName}. Your order has been saved to our system.
                </p>
              </div>
            </div>

            {!web3Sent && web3Message && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                Email notification status: {web3Message}
              </div>
            )}

            <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Order Summary
              </h2>
              <div className="space-y-2">
                {order.items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 dark:border-slate-800"
                  >
                    <span className="text-slate-700 dark:text-slate-200">
                      {item.name} × <span className="font-mono">{item.quantity}</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {item.unitPriceEtb !== null
                        ? `${(item.unitPriceEtb * item.quantity).toLocaleString()} ETB`
                        : 'Quote'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-2">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Fulfillment</p>
                  <p className="font-medium text-slate-900 dark:text-white capitalize">
                    {order.fulfillmentType}
                    {order.fulfillmentType === 'delivery' && order.deliveryDistanceKm !== null
                      ? ` (${order.deliveryDistanceKm} km)`
                      : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Payment Method</p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {order.paymentMethod}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Delivery Fee</p>
                  <p className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                    {order.deliveryFeeEtb !== null
                      ? `${order.deliveryFeeEtb.toLocaleString()} ETB`
                      : 'Confirmed by administrator'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Total (ETB)</p>
                  <p className="font-mono tabular-nums text-lg font-bold text-blue-600 dark:text-blue-400">
                    {order.totalEtb.toLocaleString()} ETB
                    {order.hasUnpricedItems ? ' + quote' : ''}
                  </p>
                </div>
              </div>

              {order.attachments.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Uploaded Artwork Files
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {order.attachments.map((att) => (
                      <a
                        key={att.url}
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>{att.filename}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setCompletedOrder(null)}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
              >
                Place Another Order
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 lg:py-16 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400 mb-2">
            Customer Ordering
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Place Your Print or Design Order
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
            Select products or services, upload your image or PDF artwork, and choose delivery or pickup in Ethiopian Birr (ETB).
          </p>
        </div>

        <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form Column */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Select Products / Services */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                01. Selected Products & Services
              </h2>

              {/* Quick Add Product or Service */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <select
                  value={quickSelectProductId}
                  onChange={(e) => setQuickSelectProductId(e.target.value)}
                  aria-label="Select product to add"
                  className="sm:col-span-8 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {products
                    .filter((p) => p.active)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.category}) —{' '}
                        {p.priceEtb !== null ? `${p.priceEtb} ETB` : 'Custom Quote'}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const found = products.find((p) => p.id === quickSelectProductId);
                    if (found) onAddProductToCart(found, 1);
                  }}
                  className="sm:col-span-4 h-10 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  Add to Order
                </button>
              </div>

              {/* Quick Service Shortcuts */}
              <div className="space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Or quick-add a service request:
                </p>
                <div className="flex flex-wrap gap-2">
                  {services.map((svc) => (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => handleQuickAddService(svc)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      + {svc.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Items List */}
              {cartItems.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  No items selected yet. Add a product or service above.
                </p>
              ) : (
                <div className="space-y-2.5 pt-2">
                  {cartItems.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500 dark:text-slate-400">{item.category}</p>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {item.name}
                        </p>
                      </div>

                      <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                        <button
                          type="button"
                          onClick={() => onUpdateCartQty(item.productId, item.quantity - 1)}
                          aria-label={`Decrease quantity for ${item.name}`}
                          className="h-8 w-8 inline-flex items-center justify-center text-slate-600 dark:text-slate-300"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={10000}
                          value={item.quantity}
                          onChange={(e) =>
                            onUpdateCartQty(item.productId, Math.max(1, Number(e.target.value) || 1))
                          }
                          aria-label={`Quantity for ${item.name}`}
                          className="w-12 h-8 text-center font-mono tabular-nums text-xs font-semibold bg-transparent text-slate-900 dark:text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => onUpdateCartQty(item.productId, item.quantity + 1)}
                          aria-label={`Increase quantity for ${item.name}`}
                          className="h-8 w-8 inline-flex items-center justify-center text-slate-600 dark:text-slate-300"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="w-24 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 dark:text-white">
                        {item.unitPriceEtb !== null
                          ? `${(item.unitPriceEtb * item.quantity).toLocaleString()} ETB`
                          : 'Quote'}
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveCartItem(item.productId)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Step 2: Upload Images & PDF Files */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                02. Upload Artwork (Images & PDF)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upload design files, reference images (PNG, JPG, WEBP, GIF, SVG), or print-ready PDF documents (up to 15 MB per file).
              </p>

              <label className="flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 bg-slate-50 dark:bg-slate-950 cursor-pointer transition-colors">
                {uploadingFiles ? (
                  <Loader2 className="w-6 h-6 text-blue-600 animate-spin mb-2" />
                ) : (
                  <Upload className="w-6 h-6 text-slate-500 dark:text-slate-400 mb-2" />
                )}
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {uploadingFiles ? 'Uploading files...' : 'Click to select images or PDF files'}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Supported: PNG, JPG, WEBP, GIF, SVG, PDF
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,application/pdf"
                  onChange={handleFileChange}
                  disabled={uploadingFiles}
                  className="sr-only"
                />
              </label>

              {uploadError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {attachments.length > 0 && (
                <div className="space-y-2">
                  {attachments.map((file, idx) => (
                    <div
                      key={`${file.url}-${idx}`}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {file.mimeType.startsWith('image/') && !file.mimeType.includes('svg') ? (
                          <img
                            src={file.url}
                            alt={file.filename}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {file.filename}
                          </p>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            {(file.sizeBytes / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove ${file.filename}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Step 3: Customer Information & Instructions */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                03. Customer Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="order-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Full Name *
                  </label>
                  <input
                    id="order-name"
                    type="text"
                    required
                    maxLength={120}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your name or organization"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="order-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Phone Number *
                  </label>
                  <input
                    id="order-phone"
                    type="tel"
                    required
                    maxLength={40}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+251 ..."
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="order-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email Address (Optional)
                </label>
                <input
                  id="order-email"
                  type="email"
                  maxLength={160}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Optional for order updates"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="order-instructions" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Order Details & Printing Instructions
                </label>
                <textarea
                  id="order-instructions"
                  rows={4}
                  maxLength={2000}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Specify dimensions, paper finish, colors, quantities, or design notes..."
                  className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Right Summary, Delivery & Payment Column */}
          <div className="lg:col-span-5 space-y-6">
            {/* Fulfillment: Delivery vs Pickup */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                04. Delivery or Pickup
              </h2>

              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setFulfillmentType('pickup')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    fulfillmentType === 'pickup'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Pickup (Free)
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillmentType('delivery')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    fulfillmentType === 'delivery'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Delivery</span>
                </button>
              </div>

              {fulfillmentType === 'delivery' ? (
                <div className="space-y-3 pt-1">
                  <div className="space-y-1.5">
                    <label htmlFor="delivery-distance" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Estimated Distance (km) *
                    </label>
                    <input
                      id="delivery-distance"
                      type="number"
                      min={0}
                      max={1000}
                      step="0.5"
                      required={fulfillmentType === 'delivery'}
                      value={deliveryDistanceKm}
                      onChange={(e) => setDeliveryDistanceKm(e.target.value)}
                      placeholder="e.g. 5"
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="delivery-address" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Delivery Location / Address *
                    </label>
                    <input
                      id="delivery-address"
                      type="text"
                      required={fulfillmentType === 'delivery'}
                      maxLength={300}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Enter delivery area or landmark"
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Distance-Based Fee: {deliveryCalculation.label}
                    </p>
                    {settings.deliveryConfig.notes && <p>{settings.deliveryConfig.notes}</p>}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Collect your finished order directly at no delivery charge.
                </p>
              )}
            </div>

            {/* Payment Method */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                05. Payment Method
              </h2>

              <div className="space-y-2">
                {enabledPayments.map((method) => (
                  <label
                    key={method.id}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                      selectedPayment === method.name
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.name}
                      checked={selectedPayment === method.name}
                      onChange={() => setSelectedPayment(method.name)}
                      className="mt-1 accent-blue-600"
                    />
                    <div className="text-xs space-y-0.5">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">
                        {method.name}
                      </p>
                      {(method.accountName || method.accountNumber) && (
                        <p className="font-mono text-slate-700 dark:text-slate-300">
                          {[method.accountName, method.accountNumber].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                  </label>
                ))}
              </div>

              {activePaymentConfig && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                  {activePaymentConfig.instructions}
                </div>
              )}
            </div>

            {/* Order Total & Submit */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Items Subtotal</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {subtotalEtb.toLocaleString()} ETB
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-400">
                    {fulfillmentType === 'pickup' ? 'Pickup' : 'Delivery Fee'}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {deliveryCalculation.feeEtb !== null
                      ? `${deliveryCalculation.feeEtb.toLocaleString()} ETB`
                      : 'Admin Quote'}
                  </span>
                </div>
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white">Total (ETB)</span>
                  <span className="font-mono tabular-nums text-xl font-bold text-blue-600 dark:text-blue-400">
                    {totalEtb.toLocaleString()} ETB
                    {hasUnpricedItems ? ' + quote' : ''}
                  </span>
                </div>
              </div>

              {submitError && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || uploadingFiles}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Submitting Order...' : 'Submit Order'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
};
