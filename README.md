# Anbinum Charitable Trust

Bilingual English and Tamil charitable trust website built with React, TypeScript, Vite, Tailwind CSS, React Router, Lucide and Framer Motion.
![alt text](<Screenshot 2026-12-03 140415.png>)
## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`; preview it with `npm run preview`.

## Content that needs trust confirmation

- Replace the temporary heart mark with the official trust emblem. See [`src/assets/logo/README.md`](./src/assets/logo/README.md).
- Replace illustrative Unsplash photos and sample gallery records with images and verified details from the trust.
- Add confirmed contact, social media, office, donation, bank and UPI information.
- Add approved leadership details and real testimonials when provided.
- Confirm service areas before presenting them as active programmes.

Volunteer, membership, Blood Support, and activity content are managed through the Anbinum Worker API at `https://api.anbinum.org`, using direct resource routes without a shared path prefix. Admin operations use the API with the existing HTTP-only session cookie. Activity images are uploaded to the Worker as files and served from their returned public URLs. Public blood searches expose availability counts only, not donor contact details. The Contact form opens a prefilled WhatsApp message that visitors review and send themselves. Membership applications do not include a profile-photo upload.

No donation payments, tax deductibility, 80G or 12A approval are represented by this site.

## Admin PWA push notifications

The admin panel registers one root-scoped service worker and automatically registers the logged-in admin's browser subscription after notification permission is granted. Volunteer registrations, membership applications, blood donor registrations, and blood requests send generic notifications to subscribed admin devices; applicant details are never included in push payloads.

Generate a VAPID key pair locally when preparing a deployment:

```bash
npm run generate:vapid-keys
```

Keep the generated private key out of this repository. Bundle the Worker source with:

```bash
npm run build:worker
```

This writes `worker-dist/worker.js`; deploy it through the existing Cloudflare Worker deployment procedure. Configure these Worker secrets (the commands prompt for values):

```bash
wrangler secret put VAPID_PUBLIC_KEY
wrangler secret put VAPID_PRIVATE_KEY
wrangler secret put VAPID_SUBJECT
```

For local production builds, `.env.production.local` contains only `VITE_VAPID_PUBLIC_KEY`; it is generated from the public key and is ignored by Git. `.env.vapid.local` is not loaded by Vite and must never be renamed to a Vite-loaded env file because it contains the Worker private key. Vite exposes only the `VITE_`-prefixed public key to frontend code.

For Vercel, open **Project → Settings → Environment Variables** and add `VITE_VAPID_PUBLIC_KEY` with the public key value for Production (and Preview/Development if those environments need push). Redeploy so Vite embeds the new public value in that build. Do not add `VAPID_PRIVATE_KEY` to Vercel or any `VITE_` variable. The Worker reads `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` from its runtime environment; `VAPID_SUBJECT` should be a contact URI such as `mailto:anbinum.charity@gmail.com`. These Worker values are intentionally not set by this repository. No database migration is needed; the implementation uses the existing `admin_push_subscriptions` table.
