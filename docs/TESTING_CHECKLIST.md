# Testing Checklist

This document is here to help you test the app quickly and know what the expected result should be.

## Before Testing

1. Make sure the Supabase database schema exists.
2. Run the SQL from [supabase.sql](/d:/Coding/Task_work_job/Task_Digital Heroes/golf-platform/supabase.sql) in the Supabase SQL editor for this project.
3. After running the SQL, refresh the Supabase dashboard and schema cache.
4. Optional local check:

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

## User Story 1: Signup And Email Verification

Goal:

- A new user can sign up, open the email link, see a success page, and know to sign in next.

Steps:

1. Open `/register`
2. Fill in name, email, password, plan, and charity
3. Submit the form
4. Open the verification email
5. Click the verification link

Expected:

- The registration page shows a success message
- The email link opens the app callback flow
- The app shows the email verified page
- The verified page tells the user to sign in

## User Story 2: Sign In

Goal:

- A verified user can sign in and reach the dashboard.

Steps:

1. Open `/login`
2. Sign in with the verified email and password

Expected:

- Redirect to `/dashboard`
- Dashboard hero loads
- User can see plan, charity, contribution percentage, and status summary cards

## User Story 3: Profile And Charity Preferences

Goal:

- A signed-in user can edit their profile, switch charities, and change their contribution setting.

Steps:

1. Sign in
2. Open `/dashboard`
3. Find the `Profile & impact` section
4. Change the name
5. Change the selected charity
6. Change the charity contribution percentage
7. Save

Expected:

- Save succeeds
- Updated values remain visible on the dashboard
- The selected charity link points to the correct charity profile

## User Story 4: Subscription Checkout

Goal:

- A signed-in user without an active subscription can begin checkout from the dashboard.

Steps:

1. Sign in
2. Open `/dashboard`
3. Click `Start monthly plan` or `Start yearly plan`

Expected:

- Stripe checkout opens
- After successful Stripe webhook processing, the user status should become active
- If email notifications are configured, the user receives a subscription update email

## User Story 5: Score Management

Goal:

- User can add, edit, and delete dated scores.

Steps:

1. Sign in
2. Open `/dashboard`
3. Enter a score between 1 and 45
4. Choose a score date
5. Save it

Expected:

- The score is saved
- It appears in the latest five list
- Editing updates it
- Deleting removes it
- Duplicate dates are blocked

If you see a table error:

- The live Supabase schema has not been created yet
- Run `supabase.sql` first

## User Story 6: Charity Directory And Profiles

Goal:

- Visitor can browse charities, search/filter them, and open richer profile pages.

Steps:

1. Open `/charities`
2. Try search
3. Try filter
4. Open a charity profile
5. Click `Choose this charity`

Expected:

- Charity cards load
- Search/filter narrows results
- Featured charity section appears
- Charity profile page shows impact and event details
- CTA buttons lead toward registration

## User Story 7: Winner Claim Submission

Goal:

- A user with a winning draw entry can submit proof details for review.

Steps:

1. Sign in as a user who has a winning entry with payout greater than 0
2. Open `/dashboard`
3. Go to the `Winner verification` section
4. Select the winning entry
5. Enter a proof summary
6. Optionally paste a proof link
7. Submit the claim

Expected:

- Claim submits successfully
- Claim appears in the `Claim status` section
- Verification should begin as `pending`
- Payout should begin as `pending`

## User Story 8: Admin Access

Goal:

- Admin can access the admin panel and core controls.

Steps:

1. Sign in as an admin
2. Open `/admin`

Expected:

- User roster loads
- Charity management loads
- Draw management loads
- Summary cards load

## User Story 9: Admin User Editing

Goal:

- Admin can edit subscriber profile values inside the app.

Steps:

1. Sign in as admin
2. Open `/admin`
3. In `Subscriber roster`, click `Edit`
4. Change full name, plan, role, charity, contribution percentage, or subscription status
5. Save

Expected:

- Save succeeds
- User card reflects the updated values

## User Story 10: Admin Charity Editing

Goal:

- Admin can create and update charity content used by public pages and signup.

Steps:

1. Sign in as admin
2. Open `/admin`
3. Use the charity form to create a new charity or edit an existing one
4. Include description, impact summary, location, support URL, and event info

Expected:

- Charity saves successfully
- It appears in the public directory if active
- It can be selected during registration

## User Story 11: Draw Publishing

Goal:

- Admin can publish a draw when active subscribers and schema tables exist.

Steps:

1. Ensure at least one user has active subscription status
2. Ensure required tables exist
3. Sign in as admin
4. Open `/admin`
5. Click `Run monthly draw`

Expected:

- Draw publishes successfully
- Latest draw appears in admin and dashboard
- If email notifications are configured, participants receive draw-result emails

## User Story 12: Admin Claim Review

Goal:

- Admin can review winner claims and move them through approval and payout states.

Steps:

1. Sign in as admin
2. Open `/admin`
3. Find the `Winner claims` section
4. Approve or reject a pending claim
5. Mark an approved claim as paid

Expected:

- Claim state updates in admin
- Updated claim state appears back in the user dashboard
- If email notifications are configured, the claimant receives a status update email

## Deployment Smoke Check

Goal:

- Verify the app is ready to run publicly after environment configuration.

Steps:

1. Follow [docs/DEPLOYMENT_GUIDE.md](/d:/Coding/Task_work_job/Task_Digital Heroes/golf-platform/docs/DEPLOYMENT_GUIDE.md)
2. Deploy to Vercel
3. Set auth redirect URLs in Supabase
4. Configure Stripe webhook
5. Configure Resend if you want emails

Expected:

- Public signup works
- Email verification returns to the app
- Dashboard and admin pages work with live services
- Webhooks update subscription data correctly

## Still Not Fully Done

These are still open PRD items:

- True file upload/storage for proof screenshots
- Draw simulation mode
- Algorithmic draw mode
- Deeper analytics and reporting
