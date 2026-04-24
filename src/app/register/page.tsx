'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'

type Charity = {
  id: string
  name: string
  description: string
}

const nextSteps = [
  'Create your account with your preferred plan and charity.',
  'Open the verification link from your email inbox.',
  'Sign in and finish subscription checkout from the dashboard.',
]

function RegisterPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialPlan = searchParams.get('plan') || 'monthly'
  const initialCharityName = searchParams.get('charity')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [plan, setPlan] = useState(initialPlan)
  const [charities, setCharities] = useState<Charity[]>([])
  const [charity, setCharity] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || (typeof window !== 'undefined' ? window.location.origin : '')

  useEffect(() => {
    async function loadCharities() {
      const response = await fetch('/api/charities')
      const result = await response.json()
      if (!response.ok) return

      const loadedCharities = result.charities || []
      setCharities(loadedCharities)

      if (initialCharityName) {
        const selected = loadedCharities.find((item: Charity) => item.name === initialCharityName)
        if (selected) {
          setCharity(selected.name)
          return
        }
      }

      if (loadedCharities[0]) {
        setCharity(loadedCharities[0].name)
      }
    }

    void loadCharities()
  }, [initialCharityName])

  const handleSignUp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setMessage('')

    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: appUrl ? `${appUrl}/api/auth/callback` : undefined,
        data: {
          full_name: name,
          selected_plan: plan,
          charity_selected: charity,
          charity_contribution_percent: 10,
          role: 'subscriber',
          subscription_status: 'pending',
        },
      },
    })

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Account created! Check your email for the verification link, then sign in after your email is confirmed.')
      setEmail('')
      setPassword('')
      setName('')
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white p-10 shadow-xl ring-1 ring-slate-200">
          <h1 className="text-4xl font-semibold text-slate-900 mb-3">Create your account</h1>
          <p className="text-slate-600 mb-8">
            Register with email, choose a charity, and start your subscription journey.
          </p>

          <div className="mb-8 rounded-3xl bg-sky-50 p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-700">What happens next</p>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {nextSteps.map((step, index) => (
                <div key={step} className="rounded-2xl bg-white px-4 py-3 text-sm text-slate-700 shadow-sm">
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Step {index + 1}</span>
                  {step}
                </div>
              ))}
            </div>
          </div>

          <form className="space-y-6" onSubmit={handleSignUp}>
            <div className="grid gap-6 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Name</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  className="mt-2 block w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                  placeholder="Your name"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  className="mt-2 block w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                  placeholder="you@example.com"
                />
              </label>
            </div>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Password</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                className="mt-2 block w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                placeholder="Create a secure password"
              />
            </label>
            <div className="grid gap-6 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Plan</span>
                <select
                  value={plan}
                  onChange={(event) => setPlan(event.target.value)}
                  className="mt-2 block w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="monthly">Monthly - $9.99</option>
                  <option value="yearly">Yearly - $99</option>
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Charity</span>
                <select
                  value={charity}
                  onChange={(event) => setCharity(event.target.value)}
                  className="mt-2 block w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                >
                  {charities.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex justify-center rounded-2xl bg-indigo-600 px-6 py-3 text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {loading ? 'Creating account...' : 'Create account'}
              </button>
              <button
                type="button"
                onClick={() => router.push('/login')}
                className="inline-flex justify-center rounded-2xl border border-slate-300 px-6 py-3 text-slate-700 hover:bg-slate-50"
              >
                Already have an account?
              </button>
            </div>
            {message ? (
              <div
                className={`rounded-2xl px-4 py-3 text-sm ${
                  message.startsWith('Account created!')
                    ? 'bg-green-100 text-green-800'
                    : 'bg-slate-100 text-slate-800'
                }`}
              >
                <p>{message}</p>
                {message.startsWith('Account created!') ? (
                  <button
                    type="button"
                    onClick={() => router.push('/login')}
                    className="mt-3 rounded-2xl bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50"
                  >
                    Go to sign in
                  </button>
                ) : null}
              </div>
            ) : null}
          </form>
        </div>
      </div>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50"><p className="text-slate-700">Loading registration...</p></div>}>
      <RegisterPageInner />
    </Suspense>
  )
}
