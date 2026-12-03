# Anbinum Charitable Trust

Bilingual English and Tamil charitable trust website built with React, TypeScript, Vite, Tailwind CSS, React Router, Lucide and Framer Motion.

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

Volunteer, membership, and activity content are managed through the Anbinum Cloudflare Worker API. Admin operations use the API with the admin session cookie. Activity images are uploaded to the Worker as files and served from their returned public URLs. Public member profiles come from the API and are limited to approved profiles enabled for public display. Contact submissions retain their existing browser-local flow. Profile photos selected for membership applications are resized in the browser before submission.

No donation payments, tax deductibility, 80G or 12A approval are represented by this site.
