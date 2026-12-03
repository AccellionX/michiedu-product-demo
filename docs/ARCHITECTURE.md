# MichiEdu Product Demo — Architecture

Independent product demonstration for MichiEdu (Tokyo tutoring / Senpai mentoring). Not an official MichiEdu application.

## Stack

- **Next.js App Router** + TypeScript (strict)
- **Tailwind CSS** design tokens aligned to MichiEdu brand
- **shadcn-style** primitives (`Button`, `Badge`, `Input`)
- **Prisma** + SQLite locally (PostgreSQL / Supabase ready)
- **next-intl** — English, Japanese, Simplified Chinese
- **Stripe SDK** — test mode or labelled simulation
- **LINE / WeChat adapters** — mock / simulated unless credentials exist
- **Vitest** — concurrency-aware tests against a real SQLite test DB

## Layers

```
src/app/[locale]/…          Presentation (pages)
src/components/…            Reusable UI
src/app/api/…               HTTP adapters
src/lib/booking/            Booking transactions + conflict prevention
src/lib/reminders/          Scheduler + atomic worker
src/lib/stripe/             Checkout + idempotent webhooks
src/lib/providers/          LINE + WeChat adapters
src/messages/               i18n catalogs
prisma/                     Schema, migrations, seed
```

## Booking

1. Validate with Zod.
2. Transaction: overlap check → create `Lesson` → create `BookingLock` (`@@unique([tutorId, startsAt])`).
3. Schedule 24h reminder with deterministic idempotency key.
4. Cancel / reschedule clears locks, cancels reminders, regenerates as needed.
5. Timestamps stored UTC; UI displays Asia/Tokyo; currency JPY.

## Reminder engine

- `ReminderJob.idempotencyKey` unique → duplicate schedule suppressed.
- Workers claim with conditional `updateMany` (status + attemptCount) so only one worker wins.
- Bounded retries + exponential backoff.
- Ambiguous provider outcomes are **not** blind-retried.
- LINE adapter supports `X-Line-Retry-Key` when live credentials exist.
- WeChat adapter is explicitly **simulated**.

## Stripe

- Checkout in test mode when `sk_test_*` is present; otherwise simulation.
- Webhooks: verify signature on raw body (live), persist `stripeEventId` uniquely first, then apply business logic.
- Duplicate deliveries return `duplicate: true` without re-applying side effects.

## Demo safety

- No registration required; seeded parent `parent_demo_sakura`.
- Floating demo navigator switches Parent / Discovery / Booking / Billing / Automation experiences.
- Footer states this is an independent demonstration.
- Never implies live LINE/WeChat/Stripe without verified credentials.
