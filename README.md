# Sahu Residency

Owner-operated monthly residential rental property website and private owner admin dashboard for **Sahu Residency** (New Medical College Area, Behind Ahuja Garej, Near Gupta Kirana, By Pass Road, Chandrapur, Maharashtra, India).

## Architecture
- **Modular Monolith (Next.js App Router, TypeScript strict mode, Tailwind CSS v4, shadcn/ui)**
- **Public Website (`src/app/(public)/`):** Home, Rooms (`/rooms`, `/rooms/[slug]`), Photo Gallery (`/gallery`), About (`/about`), FAQs (`/faq`), and Contact & Visit Request (`/contact`).
- **Private Owner Admin (`src/app/admin/`):** Protected by `src/proxy.ts` + server-side `requireAdminSession()` (`jose` HS256 JWT in `HttpOnly` cookie `sr_admin_session`). Includes Rooms, Website Content/Gallery/FAQs, Settings, Tenants, Tenancies, Rent Invoices & Offline Payments (with `pdf-lib` A4 receipts), Security Deposits, Expenses, Inquiries, Property Visits, Maintenance, Financial Reports (Recharts + CSV export), Audit Logs, and JSON Data Backup.
- **Database:** MongoDB Atlas + Mongoose (`14` collections, integer paise for all currency amounts, `Asia/Kolkata` timezone).
- **Media:**
  - Public property & room photos: Cloudinary (`src/lib/media/cloudinary.ts`).
  - Private tenant ID proofs & rental agreements: S3 / Cloudflare R2 (`src/lib/media/private-storage.ts`, 5-minute signed URLs).

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` and configure:
   - `MONGODB_URI` — MongoDB Atlas connection string
   - `JWT_SECRET` — Random secret (minimum 32 characters)
   - `ADMIN_SEED_EMAIL` & `ADMIN_SEED_PASSWORD` — Initial owner credentials
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Public property/room photo uploads
   - `PRIVATE_STORAGE_ENDPOINT`, `PRIVATE_STORAGE_REGION`, `PRIVATE_STORAGE_BUCKET`, `PRIVATE_STORAGE_ACCESS_KEY_ID`, `PRIVATE_STORAGE_SECRET_ACCESS_KEY` — Private tenant/agreement documents
   - `NEXT_PUBLIC_SITE_URL` — Production URL (for `robots.txt`, `sitemap.xml`, and canonical/OpenGraph URLs)

3. Seed the initial owner account and default `Settings` singleton:
   ```bash
   npm run seed:admin
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

## Verification Commands
```bash
npm run lint
npm test
npm run build
npx tsc --noEmit
```

## Vercel Deployment Checklist
1. Push repository to GitHub/GitLab (ensure `.env` and `.env.local` are never committed).
2. In **MongoDB Atlas** -> Network Access, allow Vercel's outbound IP access (or `0.0.0.0/0` with strong credentials & TLS).
3. In **Vercel Project Settings -> Environment Variables**, add all variables from `.env.example` (including `NEXT_PUBLIC_SITE_URL` set to your production domain).
4. Deploy and run `npm run seed:admin` once against your production database (or seed locally against the production `MONGODB_URI`).
5. Sign in at `/admin/login`, configure property contact details/PIN/map in `/admin/settings`, and take periodic JSON backups from `/admin/settings` or `/api/admin/backup/export`.
