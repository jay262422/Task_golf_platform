# Deployment Guide

This guide is here to help you move the app from local development to a public deployment without guessing what still needs configuration.

## Recommended Stack

- Frontend and server routes: Vercel
- Database and auth: Supabase
- Payments: Stripe
- Transactional email: Resend

## 1. Environment Variables

Copy [.env.example](/d:/Coding/Task_work_job/Task_Digital Heroes/golf-platform/.env.example) to `.env.local` for local work and add the same values in your Vercel project settings for production.

Required:

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `STRIPE_SECRET_KEY`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_MONTHLY_PRICE_ID`
- `STRIPE_YEARLY_PRICE_ID`

Optional but recommended:

- `RESEND_API_KEY`
- `EMAIL_FROM`

## 2. Supabase Setup

1. Create a fresh Supabase project.
2. Open the SQL editor.
3. Run [supabase.sql](/d:/Coding/Task_work_job/Task_Digital Heroes/golf-platform/supabase.sql).
4. Wait for schema cache refresh.
5. Confirm the tables with:

```bash
node scripts/check-supabase-schema.mjs
```

Expected:

- `charities: OK`
- `scores: OK`
- `draws: OK`
- `entries: OK`
- `subscriptions: OK`
- `winner_claims: OK`

## 3. Supabase Auth Configuration

In Supabase Auth settings:

- Set your site URL to your deployed app URL.
- Add these redirect URLs:
  - `http://localhost:3000/api/auth/callback`
  - `https://your-domain.com/api/auth/callback`

Why this matters:

- Signup verification emails need to return through the callback route so the user sees the proper verified flow.

## 4. Stripe Setup

1. Create monthly and yearly prices in Stripe.
2. Add their IDs to:
   - `STRIPE_MONTHLY_PRICE_ID`
   - `STRIPE_YEARLY_PRICE_ID`
3. Add a webhook endpoint pointing to:
   - `https://your-domain.com/api/webhooks/stripe`
4. Subscribe to at least:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
5. Save the webhook secret into `STRIPE_WEBHOOK_SECRET`

## 5. Email Notifications

If you want live emails for subscription changes, draw results, and winner claim updates:

1. Create a Resend account.
2. Add `RESEND_API_KEY`.
3. Add a verified sender in `EMAIL_FROM`.

Without these values:

- the app still works
- notification calls are skipped gracefully

## 6. Vercel Deployment

1. Import the repo into Vercel.
2. Set the root directory to `golf-platform` if needed.
3. Add all environment variables from section 1.
4. Deploy.
5. After deploy, test signup, verification, login, checkout, dashboard, and admin flows.

## 7. Smoke Test After Deploy

Use [docs/TESTING_CHECKLIST.md](/d:/Coding/Task_work_job/Task_Digital Heroes/golf-platform/docs/TESTING_CHECKLIST.md) and make sure these pass:

- signup sends verification email
- verification returns to the app callback and shows success
- login reaches dashboard
- checkout opens Stripe
- webhook updates subscription state
- score management saves/edits/deletes
- charity directory and profile pages load
- admin can edit users and charities
- draw publishing works
- winner claim review works
- emails send if Resend is configured

## 8. What This Does Not Automatically Solve

These still need product decisions or more implementation:

- true proof file upload/storage instead of proof links
- configurable algorithmic draw mode
- draw simulation/pre-analysis tooling
- deeper analytics and reporting
