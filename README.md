# MichiEdu Product Demonstration

Independent, publicly browsable product demo for **MichiEdu** — a Tokyo-based tutoring and mentoring platform connecting international-school students with university Senpai.

This is **not** an official MichiEdu application. Sample data is fictional. Payments and messaging run in clearly labelled simulation mode unless test credentials are provided.

## Objectives demonstrated

1. Mobile-first multilingual redesign (EN / 日本語 / 简体中文)
2. Reliable lesson scheduling, reminder automation, and Stripe billing

## Stack

Next.js App Router · TypeScript · Tailwind CSS · shadcn-style UI · Lucide · Prisma · SQLite/PostgreSQL · Stripe · Zod · Vitest · next-intl · Vercel-ready

## Quick start

```bash
# Node 20+ recommended (Node 22 works)
cp .env.example .env
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open [http://localhost:3000/en](http://localhost:3000/en).

### Demo navigation

Use the floating **Demo** control (bottom corner) to jump between:

- Parent Experience
- Tutor Discovery
- Booking Experience
- Billing Experience
- Automation Dashboard

No login required. Seeded parent: `sakura.parent@example.com` (`parent_demo_sakura`).

## Database

Default local database is SQLite (`DATABASE_URL="file:./dev.db"`).

For Supabase / PostgreSQL:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/postgres"
```

Then change `provider = "postgresql"` in `prisma/schema.prisma`, run `npx prisma migrate dev`, and `npm run db:seed`.

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Local development |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Vitest (real test DB) |
| `npm run db:seed` | Seed sample data |
| `npm run db:reset` | Reset DB + seed |

## Stripe (test mode)

Leave keys empty → **simulation mode** (labelled in UI). No real charges.

```env
STRIPE_SECRET_KEY=sk_test_…
STRIPE_WEBHOOK_SECRET=whsec_…
STRIPE_PRICE_ID=price_…
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_…
```

Webhook endpoint: `POST /api/stripe/webhook`  
Verifies signatures using the raw body, persists `stripeEventId` uniquely, and applies business changes transactionally.

## LINE reminders

Leave `LINE_CHANNEL_ACCESS_TOKEN` empty → **mock LINE provider**.

With a real token, the adapter sends push messages and uses `X-Line-Retry-Key` when supported. Ambiguous HTTP outcomes are not blind-retried.

WeChat is a **simulated** interface only — never presented as live delivery.

Process due jobs: `POST /api/reminders/process`

## Automation dashboard

Visit `/en/automation` for operational visibility and interactive controls:

- Simulate / replay reminders (idempotent)
- Simulate / replay Stripe webhooks (duplicate-safe)
- Simulate delivery failure + retry

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Deploy on Vercel

1. Push the repository.
2. Import in Vercel.
3. Set env vars (`DATABASE_URL` should be PostgreSQL for production; SQLite is for local demo only).
4. Build command: `npm run build`
5. Seed the remote database once after first migrate.

## Quality gates

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Brand note

Visual identity (navy `#14294b`, accent `#2f6fbf`, gold underline `#e8a33d`, League Spartan + Nunito + Noto Sans JP/SC) follows the public MichiEdu site at [michiedu.com](https://www.michiedu.com/en) as inspiration for this redesign demonstration.
