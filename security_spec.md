# Security Specification — EMOJI ADVERTISING

## 1. Data Invariants
1. Customers can read public catalog data (`products`, `categories`, `services`, `site_settings`) without signing in, and can submit new `orders` and `contact_messages`.
2. Customer PII (`orders` and `contact_messages`) can NEVER be read, listed, updated, or deleted by non-admin users.
3. Newly submitted orders MUST begin in status `'Pending'`, with server-validated `createdAt == request.time` and `updatedAt == request.time`, and at least 1 valid line item.
4. Newly submitted contact messages MUST begin in status `'New'` with `createdAt == request.time`.
5. Only verified administrators (`request.auth.token.email_verified == true` and either the bootstrapped owner email or an entry in `/admins/{uid}`) may mutate `products`, `categories`, `services`, `site_settings`, update order statuses, or read/manage customer orders and messages.
6. All document IDs (`productId`, `categoryId`, `serviceId`, `settingId`, `orderId`, `messageId`) must match `^[a-zA-Z0-9_-]+$` and stay within 128 characters.
7. Every string, number, and array field is bounded in size and type to prevent payload poisoning.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Order Self-Confirmation**: Customer submits order with `status: "Confirmed"` -> `PERMISSION_DENIED`.
2. **Order Ghost Field**: Customer submits order with extra shadow key `adminDiscount: 100` -> `PERMISSION_DENIED`.
3. **Order PII Scraping (List)**: Unauthenticated or non-admin user attempts `list` on `/orders` -> `PERMISSION_DENIED`.
4. **Order PII Scraping (Get)**: Unauthenticated or non-admin user attempts `get` on `/orders/order-123` -> `PERMISSION_DENIED`.
5. **Contact Message List Leak**: Non-admin attempts `list` on `/contact_messages` -> `PERMISSION_DENIED`.
6. **Product Catalog Tampering**: Non-admin attempts to update A4 Stickers price in `/products/a4_stickers` -> `PERMISSION_DENIED`.
7. **Admin Privilege Escalation**: Non-admin user attempts to create `/admins/{theirUid}` -> `PERMISSION_DENIED`.
8. **Unverified Admin Email Spoof**: User with `email_verified: false` attempts admin write -> `PERMISSION_DENIED`.
9. **Empty Order Items**: Customer submits order with `items: []` -> `PERMISSION_DENIED`.
10. **Invalid Payment Method**: Customer submits order with `paymentMethod: "Crypto"` -> `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: Customer submits order with backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
12. **ID Poisoning**: Write attempt to `/orders/` with a 500-character invalid ID containing `/` or spaces -> `PERMISSION_DENIED`.
