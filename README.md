# MBC GLOBAL – NO COINS (Cloudflare Workers + D1 + R2)

## Setup (Saita)
1. `npm install`
2. `npx wrangler login`
3. R2 bucket: `npx wrangler r2 bucket create mbc-global-files`
4. Secrets (run each, paste the value):
   - `npx wrangler secret put FLW_SECRET_KEY`   (Flutterwave secret key)
   - `npx wrangler secret put FLW_SECRET_HASH`  (Flutterwave webhook secret hash)
   - `npx wrangler secret put ADMIN_EMAIL`      (the email that becomes admin)
   - `npx wrangler secret put SETUP_KEY`        (any long random text)
5. `npm run deploy`
6. Create tables + sample data (once):
   `curl -X POST https://YOUR-WORKER-URL/api/setup -H "x-req: 1" -H "x-setup: YOUR_SETUP_KEY"`
7. Register on the website using ADMIN_EMAIL → that account is the admin. Open Profile → Admin Panel.
8. Flutterwave dashboard → Webhooks: `https://YOUR-WORKER-URL/api/webhook`, secret hash = FLW_SECRET_HASH.

## Local dev
Create `.dev.vars` with the 4 secrets above, then `npm run dev`.
The D1 database id is already set in wrangler.toml (mbc-global).

## Admin
Admin Panel can list / add / edit / delete rows in: users, products, categories, orders, payments, vendors, banners, settings, messages, notifications, audit_logs. Product images upload to R2.

## Not included yet
Email verification, password reset, multi-currency conversion, vendor self-service, wishlist and address pages.
Flutterwave static-IP: Workers have no fixed outbound IP; confirm with Flutterwave if your account needs whitelisting.

## Update: business pages (run once after deploying)
`curl -X POST https://YOUR-WORKER-URL/api/migrate -H "x-req: 1" -H "x-setup: YOUR_SETUP_KEY"`
Adds the `inquiries` and `wishlists` tables and the new categories (renames only untouched default category names). Existing data is kept. Inquiries appear in Admin Panel → inquiries.

## Update: admin full control + change password (run migrate again)
`curl -X POST https://YOUR-WORKER-URL/api/migrate -H "x-req: 1" -H "x-setup: YOUR_SETUP_KEY"` (safe to repeat; adds products.images).
- Admin Panel → products → + New: name, description, price, category, stock, main image + extra images (many uploads), status.
- Admin can also edit order_items and wishlists, and reset any user's password (users → Edit → "new password").
- Customers: Profile → Change Password (needs old password). Forgot it → Contact admin.
