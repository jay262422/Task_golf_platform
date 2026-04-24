import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { supabaseAdmin } from '@/lib/supabase-server'

async function getUserFromToken(request: Request) {
  const authHeader = request.headers.get('authorization')
  const token = authHeader?.split(' ')[1]
  if (!token) return { error: 'Missing authorization token' }

  const { data, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !data.user) return { error: error?.message || 'Invalid token' }
  return { user: data.user }
}

export async function POST(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  const user = auth.user

  const body = await request.json()
  const { priceId, plan } = body
  const resolvedPriceId =
    priceId ||
    (plan === 'yearly'
      ? process.env.STRIPE_YEARLY_PRICE_ID
      : plan === 'monthly'
      ? process.env.STRIPE_MONTHLY_PRICE_ID
      : null)

  if (!resolvedPriceId) {
    return NextResponse.json({ error: 'A valid plan is required' }, { status: 400 })
  }

  try {
    // Check if customer already exists
    const customerList = await stripe.customers.list({ email: user.email!, limit: 1 })
    let customerId = customerList.data.length > 0 ? customerList.data[0].id : null

    if (!customerId) {
      const newCustomer = await stripe.customers.create({
        email: user.email!,
        name: user.user_metadata?.name || '',
      })
      customerId = newCustomer.id
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [{ price: resolvedPriceId, quantity: 1 }],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/dashboard`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/register`,
    })

    return NextResponse.json({ url: session.url })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to create checkout session'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
