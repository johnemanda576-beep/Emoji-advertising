import type { OrderAttachment, OrderRecord } from '../types/index.ts';

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';

// Duplicate submission prevention tracking
const activeSubmissions = new Set<string>();
const recentSubmissionTimestamps = new Map<string, number>();
const DUPLICATE_COOLDOWN_MS = 10_000;

function getAccessKey(): string {
  return (import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined)?.trim() || '';
}

export function isWeb3FormsConfigured(): boolean {
  const key = getAccessKey();
  return Boolean(key && key !== 'YOUR_ACCESS_KEY');
}

export interface Web3FormsResult {
  sent: boolean;
  configured: boolean;
  message: string;
}

async function submitToWeb3Forms(
  submissionKey: string,
  payload: Record<string, string>
): Promise<Web3FormsResult> {
  if (activeSubmissions.has(submissionKey)) {
    throw new Error('A submission is already in progress. Please wait a moment.');
  }

  const lastSent = recentSubmissionTimestamps.get(submissionKey);
  if (lastSent && Date.now() - lastSent < DUPLICATE_COOLDOWN_MS) {
    throw new Error('Duplicate submission detected. Please wait a few seconds before submitting again.');
  }

  const accessKey = getAccessKey();
  if (!accessKey || accessKey === 'YOUR_ACCESS_KEY') {
    return {
      sent: false,
      configured: false,
      message: 'Web3Forms access key (VITE_WEB3FORMS_ACCESS_KEY) is not configured yet.',
    };
  }

  activeSubmissions.add(submissionKey);
  try {
    const response = await fetch(WEB3FORMS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        access_key: accessKey,
        ...payload,
      }),
    });

    const data = (await response.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
    } | null;

    if (!response.ok || !data?.success) {
      throw new Error(data?.message || `Web3Forms request failed (${response.status}).`);
    }

    recentSubmissionTimestamps.set(submissionKey, Date.now());
    return {
      sent: true,
      configured: true,
      message: data.message || 'Submitted via Web3Forms successfully.',
    };
  } finally {
    activeSubmissions.delete(submissionKey);
  }
}

export interface ContactSubmissionInput {
  customerName: string;
  email: string;
  phone: string;
  message: string;
}

export async function submitContactViaWeb3Forms(
  input: ContactSubmissionInput
): Promise<Web3FormsResult> {
  const key = `contact:${input.email.toLowerCase()}:${input.message.slice(0, 40)}`;
  return submitToWeb3Forms(key, {
    subject: `EMOJI ADVERTISING Contact Inquiry from ${input.customerName}`,
    from_name: 'EMOJI ADVERTISING Website',
    name: input.customerName,
    email: input.email,
    phone: input.phone || 'Not provided',
    message: input.message,
  });
}

export async function submitOrderViaWeb3Forms(
  order: Omit<OrderRecord, 'createdAt' | 'updatedAt' | 'web3formsSynced'>,
  originUrl: string
): Promise<Web3FormsResult> {
  const itemsText = order.items
    .map((item) => {
      const priceStr =
        item.unitPriceEtb !== null ? `${item.unitPriceEtb.toLocaleString()} ETB` : 'Quote / Admin-configured';
      return `- ${item.name} (${item.category}) x ${item.quantity} @ ${priceStr}`;
    })
    .join('\n');

  const filesText =
    order.attachments.length > 0
      ? order.attachments
          .map(
            (file) =>
              `- ${file.filename} (${file.mimeType}, ${(file.sizeBytes / 1024).toFixed(1)} KB): ${originUrl}${file.url}`
          )
          .join('\n')
      : 'No files attached';

  const deliveryLine =
    order.fulfillmentType === 'delivery'
      ? `Delivery (Distance: ${order.deliveryDistanceKm ?? 'N/A'} km, Address: ${order.deliveryAddress || 'Not specified'}, Fee: ${order.deliveryFeeEtb !== null ? `${order.deliveryFeeEtb.toLocaleString()} ETB` : 'To be confirmed'})`
      : 'Customer Pickup (0 ETB)';

  const totalText = `${order.totalEtb.toLocaleString()} ETB${order.hasUnpricedItems ? ' (+ quote items)' : ''}`;

  const composedMessage = [
    `Order Number: ${order.orderNumber}`,
    `Customer Name: ${order.customerName}`,
    `Phone Number: ${order.customerPhone}`,
    `Email: ${order.customerEmail || 'Not provided'}`,
    '',
    'Ordered Products:',
    itemsText,
    '',
    `Subtotal: ${order.subtotalEtb.toLocaleString()} ETB`,
    `Fulfillment: ${deliveryLine}`,
    `Total Price: ${totalText}`,
    `Payment Method: ${order.paymentMethod}`,
    '',
    'Customer Instructions:',
    order.instructions || 'None',
    '',
    'Uploaded Files (stored via /api/uploads):',
    filesText,
  ].join('\n');

  const key = `order:${order.orderNumber}`;
  return submitToWeb3Forms(key, {
    subject: `New Order ${order.orderNumber} — EMOJI ADVERTISING`,
    from_name: 'EMOJI ADVERTISING Storefront',
    name: order.customerName,
    phone: order.customerPhone,
    email: order.customerEmail || 'no-email-provided@emojiadvertising.local',
    order_number: order.orderNumber,
    payment_method: order.paymentMethod,
    fulfillment: order.fulfillmentType,
    total_etb: totalText,
    message: composedMessage,
  });
}

export async function uploadOrderFiles(files: File[]): Promise<OrderAttachment[]> {
  if (files.length === 0) return [];

  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }

  const response = await fetch('/api/uploads', {
    method: 'POST',
    body: formData,
  });

  const data = (await response.json().catch(() => null)) as {
    files?: OrderAttachment[];
    error?: string;
  } | null;

  if (!response.ok || !data?.files) {
    throw new Error(data?.error || 'Failed to upload files.');
  }

  return data.files;
}
