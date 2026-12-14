# EMOJI ADVERTISING — Full-Stack Web Application

A complete storefront, customer ordering system, file upload backend, Web3Forms integration, and protected administrator dashboard for **EMOJI ADVERTISING**.

## Environment Variables
Create a `.env` file based on `.env.example`:

- `VITE_WEB3FORMS_ACCESS_KEY`: Your public Web3Forms access key from https://web3forms.com (used for contact inquiries and order email notifications via `https://api.web3forms.com/submit`).
- `PORT`: Server port (defaults to `3000`).

## Local Installation & Development
```bash
npm install
npm run dev
```
The Express + Vite server runs on port `3000`.

## Production Build & Start
```bash
npm run build
npm run start
```

## Database & Security Rules
- Database configuration is stored in `firebase-applet-config.json` (Firestore Enterprise Edition).
- Schema blueprint is documented in `firebase-blueprint.json`.
- Security rules in `firestore.rules` protect customer PII (`orders`, `contact_messages`) while allowing public catalog reads and customer order submissions.

## Deployment
- **Node.js Full-Stack**: Deploy to any Node.js hosting platform (Cloud Run, Render, Railway) running `npm run build` and `npm run start`.
- **Frontend Static Hosting (Vercel / Netlify)**: Set `VITE_WEB3FORMS_ACCESS_KEY` in environment variables and point `/api/*` requests to your Node.js Express backend so artwork file uploads (`/api/uploads`) persist properly.

## Testing Checklist
1. Browse **Services** (Banner Printing, Stickers, Stationery, Graphic Design, Custom Orders) and open **View Details**.
2. Filter **Products** by category and verify **A4 Stickers** displays **70 ETB**.
3. Add products to **Cart**, adjust quantities, and proceed to **Order**.
4. Upload an image or PDF file, choose Pickup or distance-based Delivery, select a payment method, and submit an order.
5. Sign into **Admin** with your authorized Google account to manage products, categories, order statuses, delivery fees, payment details, and website content.
