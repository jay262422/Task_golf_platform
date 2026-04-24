import { NextRequest, NextResponse } from 'next/server'
import type { Stripe } from 'stripe'
import { stripe } from '@/lib/stripe'
import { supabaseAdmin } from '@/lib/supabase-server'
import { notifySubscriptionStatusUpdated } from '@/lib/notifications'

type AuthListUser = {
  id: string
  email?: string
  user_metadata?: Record<string, unknown>
}

export async function POST(request: NextRequest) {
  const body = await request.text()
  const sig = request.headers.get('stripe-signature')!

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return NextResponse.json({ error: `Webhook signature verification failed.` }, { status: 400 })
  }

  const supabase = supabaseAdmin

  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
      const subscription = event.data.object as Stripe.Subscription
      const customer = await stripe.customers.retrieve(subscription.customer as string) as Stripe.Customer
      const userEmail = customer.email!

      // Find user by email
      const { data: userList, error: userListError } = await supabase.auth.admin.listUsers({ perPage: 100 })
      if (userListError) {
        console.error('Unable to fetch users:', userListError)
        return NextResponse.json({ received: true })
      }

      const foundUser = userList.users.find((u: AuthListUser) => u.email === userEmail)
      if (!foundUser) {
        console.error('User not found for email:', userEmail)
        return NextResponse.json({ received: true })
      }

      const status = subscription.status
      const amount = subscription.items.data[0].price.unit_amount! / 100 // Convert cents to dollars
      const plan = subscription.items.data[0].price.recurring?.interval === 'year' ? 'yearly' : 'monthly'
      const metadata = foundUser.user_metadata || {}
      const subscriptionStatus = status === 'active' || status === 'trialing' ? 'active' : status

      // Upsert subscription
      await supabase.from('subscriptions').upsert({
        user_id: foundUser.id,
        plan,
        status,
        amount,
        started_at: new Date(subscription.created * 1000).toISOString(),
      })

      await supabase.auth.admin.updateUserById(foundUser.id, {
        user_metadata: {
          ...metadata,
          selected_plan: plan,
          subscription_status: subscriptionStatus,
        },
      })

      if (foundUser.email) {
        await notifySubscriptionStatusUpdated(foundUser.email, subscriptionStatus, plan)
      }

      break

    case 'customer.subscription.deleted':
      const deletedSub = event.data.object as Stripe.Subscription
      const deletedCustomer = await stripe.customers.retrieve(deletedSub.customer as string) as Stripe.Customer
      const deletedEmail = deletedCustomer.email!

      const { data: deletedUserList, error: deletedUserListError } = await supabase.auth.admin.listUsers({ perPage: 100 })
      if (deletedUserListError) {
        console.error('Unable to fetch users:', deletedUserListError)
        return NextResponse.json({ received: true })
      }

      const deletedUser = deletedUserList.users.find((u: AuthListUser) => u.email === deletedEmail)
      if (deletedUser) {
        await supabase.from('subscriptions').update({ status: 'canceled' }).eq('user_id', deletedUser.id)
        await supabase.auth.admin.updateUserById(deletedUser.id, {
          user_metadata: {
            ...(deletedUser.user_metadata || {}),
            subscription_status: 'canceled',
          },
        })

        if (deletedUser.email) {
          const plan = typeof deletedUser.user_metadata?.selected_plan === 'string' ? deletedUser.user_metadata.selected_plan : 'subscription'
          await notifySubscriptionStatusUpdated(deletedUser.email, 'canceled', plan)
        }
      }
      break

    default:
      console.log(`Unhandled event type ${event.type}`)
  }

  return NextResponse.json({ received: true })
}
