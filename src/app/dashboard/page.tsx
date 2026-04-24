'use client'

import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'

type ScoreEntry = {
  id: string
  score: number
  score_date: string
  created_at: string
}

type DrawSummary = {
  id: string
  created_at: string
  winning_numbers: number[]
  total_pool: number
  rollover_amount: number
  status: string
}

type Subscription = {
  id: string
  plan: string
  status: string
  amount: number
  started_at: string
}

type EntrySummary = {
  totalEntries: number
  winningEntries: number
  totalWon: number
}

type EntryResult = {
  id: string
  created_at: string
  numbers: number[]
  match_count: number
  prize_tier: string
  payout: number
}

type WinnerClaim = {
  id: string
  entry_id: string
  proof_summary: string
  proof_link?: string | null
  verification_status: string
  payout_status: string
  admin_notes?: string | null
  submitted_at: string
  reviewed_at?: string | null
  paid_at?: string | null
}

type Charity = {
  id: string
  slug?: string | null
  name: string
  description: string
  impact_summary?: string | null
  location?: string | null
  support_url?: string | null
  upcoming_event?: string | null
}

type Session = {
  user: {
    id: string
    email?: string
    user_metadata?: {
      full_name?: string
      role?: string
      selected_plan?: string
      charity_selected?: string
      subscription_status?: string
      charity_contribution_percent?: number
    }
  }
  access_token: string
} | null | undefined

function useSession() {
  const [session, setSession] = useState<Session>(undefined)

  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      setSession(session as Session)
    }

    void getSession()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session as Session)
    })

    return () => subscription.unsubscribe()
  }, [])

  return session
}

function formatPlan(plan?: string | null) {
  if (plan === 'yearly') return 'Yearly'
  if (plan === 'monthly') return 'Monthly'
  return 'Monthly'
}

function isActiveSubscription(status?: string | null) {
  return status === 'active' || status === 'trialing'
}

export default function DashboardPage() {
  const session = useSession()
  const router = useRouter()
  const [scores, setScores] = useState<ScoreEntry[]>([])
  const [scoreValue, setScoreValue] = useState('')
  const [scoreDate, setScoreDate] = useState(() => new Date().toISOString().split('T')[0])
  const [editingScoreId, setEditingScoreId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [pageLoading, setPageLoading] = useState(true)
  const [savingScore, setSavingScore] = useState(false)
  const [draw, setDraw] = useState<DrawSummary | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [entrySummary, setEntrySummary] = useState<EntrySummary | null>(null)
  const [recentEntries, setRecentEntries] = useState<EntryResult[]>([])
  const [claims, setClaims] = useState<WinnerClaim[]>([])
  const [claimEntryId, setClaimEntryId] = useState('')
  const [proofSummary, setProofSummary] = useState('')
  const [proofLink, setProofLink] = useState('')
  const [submittingClaim, setSubmittingClaim] = useState(false)
  const [checkoutLoading, setCheckoutLoading] = useState<'monthly' | 'yearly' | null>(null)
  const [availableCharities, setAvailableCharities] = useState<Charity[]>([])
  const [profileName, setProfileName] = useState('')
  const [profileCharity, setProfileCharity] = useState('')
  const [contributionPercent, setContributionPercent] = useState(10)
  const [savingProfile, setSavingProfile] = useState(false)

  const authHeader = () => ({ Authorization: `Bearer ${session?.access_token}` })
  const selectedPlan = session?.user.user_metadata?.selected_plan || 'monthly'
  const subscriptionState = subscription?.status || session?.user.user_metadata?.subscription_status || 'pending'
  const hasActiveSubscription = isActiveSubscription(subscription?.status || session?.user.user_metadata?.subscription_status)

  const selectedCharityRecord = useMemo(
    () => availableCharities.find((charity) => charity.name === profileCharity) || null,
    [availableCharities, profileCharity]
  )

  async function fetchScores() {
    if (!session) return
    const response = await fetch('/api/scores', {
      headers: authHeader(),
    })
    const result = await response.json()
    if (response.ok) {
      setScores(result.scores || [])
    } else {
      setMessage(result.error || 'Failed to load scores')
    }
  }

  async function fetchLatestDraw() {
    const response = await fetch('/api/draws/latest')
    const result = await response.json()
    if (response.ok) {
      setDraw(result.draw)
    }
  }

  async function fetchAdminRole() {
    if (!session) return
    const response = await fetch('/api/admin/role', {
      headers: authHeader(),
    })
    if (!response.ok) {
      setIsAdmin(false)
      return
    }
    const result = await response.json()
    setIsAdmin(result.role === 'admin')
  }

  async function fetchSubscription() {
    if (!session) return
    const response = await fetch('/api/subscription', {
      headers: authHeader(),
    })
    const result = await response.json()
    if (response.ok) {
      setSubscription(result.subscription)
    }
  }

  async function fetchEntries() {
    if (!session) return
    const response = await fetch('/api/entries', {
      headers: authHeader(),
    })
    const result = await response.json()
    if (response.ok) {
      setEntrySummary(result.summary || null)
      setRecentEntries(result.entries || [])
    }
  }

  async function fetchClaims() {
    if (!session) return
    const response = await fetch('/api/claims', {
      headers: authHeader(),
    })
    const result = await response.json()
    if (response.ok) {
      setClaims(result.claims || [])
    }
  }

  async function fetchCharities() {
    const response = await fetch('/api/charities')
    const result = await response.json()
    if (response.ok) {
      setAvailableCharities(result.charities || [])
    }
  }

  async function fetchProfile() {
    if (!session) return
    const response = await fetch('/api/profile', {
      headers: authHeader(),
    })
    const result = await response.json()
    if (!response.ok) {
      return
    }

    const metadata = result.profile?.metadata || {}
    setProfileName(metadata.full_name || '')
    setProfileCharity(metadata.charity_selected || '')
    setContributionPercent(Number(metadata.charity_contribution_percent || 10))
  }

  const loadDashboard = useEffectEvent(async () => {
    setPageLoading(true)
    await Promise.all([
      fetchScores(),
      fetchLatestDraw(),
      fetchAdminRole(),
      fetchSubscription(),
      fetchEntries(),
      fetchClaims(),
      fetchCharities(),
      fetchProfile(),
    ])
    setPageLoading(false)
  })

  useEffect(() => {
    if (session === undefined) return
    if (session === null) {
      router.push('/login')
      return
    }
    const timer = setTimeout(() => {
      void loadDashboard()
    }, 0)

    return () => clearTimeout(timer)
  }, [session, router])

  const scoreSummary = useMemo(() => {
    if (!scores.length) return 'No score history yet'
    return `${scores.length} recent score${scores.length === 1 ? '' : 's'} saved`
  }, [scores])

  const impactSummary = useMemo(() => {
    if (!selectedCharityRecord?.impact_summary) {
      return 'Your selected charity will stay visible throughout your dashboard so the impact side of the membership never fades into the background.'
    }

    return selectedCharityRecord.impact_summary
  }, [selectedCharityRecord])

  const resetScoreForm = () => {
    setScoreValue('')
    setScoreDate(new Date().toISOString().split('T')[0])
    setEditingScoreId(null)
  }

  const handleScoreSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')

    const value = Number(scoreValue)
    if (!Number.isInteger(value) || value < 1 || value > 45) {
      setMessage('Score must be a whole number between 1 and 45.')
      return
    }

    if (!scoreDate) {
      setMessage('Please choose the date the score was recorded.')
      return
    }

    setSavingScore(true)

    const response = await fetch('/api/scores', {
      method: editingScoreId ? 'PATCH' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader(),
      },
      body: JSON.stringify(
        editingScoreId
          ? { id: editingScoreId, score: value, scoreDate }
          : { score: value, scoreDate }
      ),
    })

    const result = await response.json()

    if (response.ok) {
      setMessage(editingScoreId ? 'Score updated successfully.' : 'Score saved successfully.')
      resetScoreForm()
      await fetchScores()
    } else {
      setMessage(result.error || 'Unable to save score')
    }

    setSavingScore(false)
  }

  const handleEditScore = (entry: ScoreEntry) => {
    setEditingScoreId(entry.id)
    setScoreValue(String(entry.score))
    setScoreDate(entry.score_date)
    setMessage('Editing score entry. Update the values and save again.')
  }

  const handleDeleteScore = async (id: string) => {
    if (typeof window !== 'undefined' && !window.confirm('Delete this score entry?')) {
      return
    }

    setMessage('')
    const response = await fetch(`/api/scores?id=${id}`, {
      method: 'DELETE',
      headers: authHeader(),
    })
    const result = await response.json()

    if (response.ok) {
      setMessage('Score deleted successfully.')
      if (editingScoreId === id) {
        resetScoreForm()
      }
      await fetchScores()
    } else {
      setMessage(result.error || 'Unable to delete score')
    }
  }

  const handleSaveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')

    const parsedContribution = Number(contributionPercent)
    if (!Number.isInteger(parsedContribution) || parsedContribution < 10 || parsedContribution > 100) {
      setMessage('Charity contribution must be a whole number between 10 and 100.')
      return
    }

    setSavingProfile(true)
    const response = await fetch('/api/profile', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader(),
      },
      body: JSON.stringify({
        full_name: profileName.trim(),
        charity_selected: profileCharity,
        charity_contribution_percent: parsedContribution,
      }),
    })

    const result = await response.json()
    if (response.ok) {
      setProfileName(result.user?.user_metadata?.full_name || profileName.trim())
      setProfileCharity(result.user?.user_metadata?.charity_selected || profileCharity)
      setContributionPercent(Number(result.user?.user_metadata?.charity_contribution_percent || parsedContribution))
      setMessage('Profile and charity preferences updated successfully.')
    } else {
      setMessage(result.error || 'Unable to save your profile settings.')
    }
    setSavingProfile(false)
  }

  const startCheckout = async (plan: 'monthly' | 'yearly') => {
    if (!session) return

    setCheckoutLoading(plan)
    setMessage('')

    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader(),
      },
      body: JSON.stringify({ plan }),
    })

    const result = await response.json()
    if (response.ok && result.url) {
      window.location.href = result.url
      return
    }

    setCheckoutLoading(null)
    setMessage(result.error || 'Unable to start checkout.')
  }

  const winningEntriesWithoutClaim = recentEntries.filter(
    (entry) => Number(entry.payout || 0) > 0 && !claims.some((claim) => claim.entry_id === entry.id)
  )

  const handleSubmitClaim = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!claimEntryId || !proofSummary) {
      setMessage('Choose a winning entry and provide proof details before submitting.')
      return
    }

    setSubmittingClaim(true)
    setMessage('')

    const response = await fetch('/api/claims', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader(),
      },
      body: JSON.stringify({
        entryId: claimEntryId,
        proofSummary,
        proofLink,
      }),
    })

    const result = await response.json()
    if (response.ok) {
      setMessage('Winner claim submitted successfully.')
      setClaimEntryId('')
      setProofSummary('')
      setProofLink('')
      await fetchClaims()
    } else {
      setMessage(result.error || 'Unable to submit your winner claim')
    }

    setSubmittingClaim(false)
  }

  if (pageLoading || session === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-700">Loading your dashboard...</p>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#eef7ff_0%,#f8fafc_42%,#ffffff_100%)] py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 overflow-hidden rounded-[2rem] border border-sky-100 bg-white shadow-[0_25px_80px_rgba(14,116,144,0.12)]">
          <div className="bg-[radial-gradient(circle_at_top_left,#dbeafe,transparent_35%),radial-gradient(circle_at_top_right,#fde68a,transparent_30%),linear-gradient(135deg,#0f172a,#1d4ed8)] px-8 py-10 text-white">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-sky-100">Subscriber Dashboard</p>
                <h1 className="mt-3 text-4xl font-semibold">
                  {profileName || session.user.email || 'Welcome back'}
                </h1>
                <p className="mt-3 max-w-2xl text-sm text-sky-50 sm:text-base">
                  Track your scores, keep your subscription active, and stay connected to the cause your membership is helping fund.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/charities" className="rounded-2xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-medium text-white hover:bg-white/20">
                  Explore charities
                </Link>
                {selectedCharityRecord?.slug ? (
                  <Link href={`/charities/${selectedCharityRecord.slug}`} className="rounded-2xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-medium text-white hover:bg-white/20">
                    View your charity
                  </Link>
                ) : null}
                {isAdmin ? (
                  <Link href="/admin" className="rounded-2xl bg-white px-5 py-3 text-sm font-medium text-slate-900 hover:bg-slate-100">
                    Admin section
                  </Link>
                ) : null}
              </div>
            </div>
          </div>

          <div className="grid gap-4 px-8 py-6 md:grid-cols-5">
            <div className="rounded-3xl bg-slate-50 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Subscription</p>
              <p className="mt-2 text-lg font-semibold text-slate-900">
                {hasActiveSubscription ? `${formatPlan(subscription?.plan || selectedPlan)} active` : `${formatPlan(selectedPlan)} selected`}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Status: <span className="capitalize">{subscriptionState}</span>
              </p>
            </div>
            <div className="rounded-3xl bg-slate-50 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Charity</p>
              <p className="mt-2 text-lg font-semibold text-slate-900">{profileCharity || 'Not selected yet'}</p>
              <p className="mt-1 text-sm text-slate-600">{selectedCharityRecord?.location || 'Chosen by you'}</p>
            </div>
            <div className="rounded-3xl bg-slate-50 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Contribution</p>
              <p className="mt-2 text-lg font-semibold text-slate-900">{contributionPercent}%</p>
              <p className="mt-1 text-sm text-slate-600">Directed toward your chosen cause</p>
            </div>
            <div className="rounded-3xl bg-slate-50 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Score Tracker</p>
              <p className="mt-2 text-lg font-semibold text-slate-900">{scoreSummary}</p>
              <p className="mt-1 text-sm text-slate-600">We keep your latest five dated entries</p>
            </div>
            <div className="rounded-3xl bg-slate-50 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Latest Draw</p>
              <p className="mt-2 text-lg font-semibold text-slate-900">
                {draw ? new Date(draw.created_at).toLocaleDateString() : 'No draw yet'}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {draw ? `Pool $${draw.total_pool.toFixed(2)}` : 'Results will appear here'}
              </p>
            </div>
          </div>
        </div>

        {!hasActiveSubscription ? (
          <section className="mb-8 rounded-[2rem] border border-amber-200 bg-amber-50 p-8 shadow-sm">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-700">Next Step</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-900">Activate your subscription to join the monthly draws</h2>
                <p className="mt-2 max-w-2xl text-slate-700">
                  Your account is ready. Finish checkout on your preferred plan and your dashboard will start reflecting active participation automatically.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={() => startCheckout('monthly')}
                  disabled={checkoutLoading !== null}
                  className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {checkoutLoading === 'monthly' ? 'Opening checkout...' : 'Start monthly plan'}
                </button>
                <button
                  onClick={() => startCheckout('yearly')}
                  disabled={checkoutLoading !== null}
                  className="rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
                >
                  {checkoutLoading === 'yearly' ? 'Opening checkout...' : 'Start yearly plan'}
                </button>
              </div>
            </div>
          </section>
        ) : null}

        <div className="mb-8 grid gap-8 xl:grid-cols-[1.05fr_0.95fr]">
          <section className="rounded-[2rem] bg-white p-8 shadow-lg ring-1 ring-slate-100">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-600">Profile & impact</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-900">Keep your member profile aligned with your cause</h2>
                <p className="text-slate-600">Update your name, switch charities, and choose how much of your membership should be framed as charity contribution inside the experience.</p>
              </div>
              {selectedCharityRecord?.support_url ? (
                <a
                  href={selectedCharityRecord.support_url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-2xl border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Support directly
                </a>
              ) : null}
            </div>

            <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSaveProfile}>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Full name</span>
                <input
                  value={profileName}
                  onChange={(event) => setProfileName(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                  placeholder="Your full name"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Chosen charity</span>
                <select
                  value={profileCharity}
                  onChange={(event) => setProfileCharity(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Select a charity</option>
                  {availableCharities.map((charity) => (
                    <option key={charity.id} value={charity.name}>
                      {charity.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Charity contribution %</span>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={contributionPercent}
                  onChange={(event) => setContributionPercent(Number(event.target.value))}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                />
              </label>
              <div className="rounded-3xl bg-slate-50 p-5">
                <p className="text-sm font-semibold text-slate-900">Current charity note</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{impactSummary}</p>
                {selectedCharityRecord?.upcoming_event ? (
                  <p className="mt-3 text-sm text-slate-500">Upcoming event: {selectedCharityRecord.upcoming_event}</p>
                ) : null}
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-2xl bg-indigo-600 px-5 py-3 text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {savingProfile ? 'Saving profile...' : 'Save profile settings'}
                </button>
              </div>
            </form>
          </section>

          {draw ? (
            <section className="rounded-[2rem] bg-white p-8 shadow-lg ring-1 ring-slate-100">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-600">Latest draw</p>
                  <h2 className="mt-2 text-2xl font-semibold text-slate-900">Results are live</h2>
                  <p className="text-slate-600">Winning numbers from the most recent published draw.</p>
                </div>
                <div className="text-sm text-slate-500">
                  Rollover: <span className="font-medium text-slate-900">${draw.rollover_amount.toFixed(2)}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                {draw.winning_numbers.map((number) => (
                  <span key={number} className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-sky-100 text-xl font-semibold text-sky-700">
                    {number}
                  </span>
                ))}
              </div>
              <p className="mt-5 text-sm text-slate-600">
                We also send draw and claim-status emails when email delivery is configured, so important account changes do not stay trapped inside the dashboard.
              </p>
            </section>
          ) : (
            <section className="rounded-[2rem] bg-white p-8 shadow-lg ring-1 ring-slate-100">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-600">Latest draw</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">No published draw yet</h2>
              <p className="mt-3 text-slate-600">
                Once the admin team runs the next draw, the winning numbers and your participation history will appear here.
              </p>
            </section>
          )}
        </div>

        <div className="grid gap-8 xl:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-[2rem] bg-white p-8 shadow-lg ring-1 ring-slate-100">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">Score management</h2>
                <p className="text-slate-600">
                  Save dated Stableford scores, keep only your newest five records, and edit or remove older entries when needed.
                </p>
              </div>
              {editingScoreId ? (
                <button
                  type="button"
                  onClick={resetScoreForm}
                  className="rounded-2xl border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Cancel edit
                </button>
              ) : null}
            </div>

            <form className="grid gap-4 md:grid-cols-[1fr_1fr_auto]" onSubmit={handleScoreSubmit}>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Score</span>
                <input
                  type="number"
                  min={1}
                  max={45}
                  value={scoreValue}
                  onChange={(event) => setScoreValue(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                  placeholder="Enter score 1-45"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Score date</span>
                <input
                  type="date"
                  value={scoreDate}
                  onChange={(event) => setScoreDate(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={savingScore}
                className="mt-7 rounded-2xl bg-indigo-600 px-6 py-3 text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {savingScore ? 'Saving...' : editingScoreId ? 'Update score' : 'Save score'}
              </button>
            </form>

            {message ? <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">{message}</p> : null}
          </section>

          <section className="rounded-[2rem] bg-white p-8 shadow-lg ring-1 ring-slate-100">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-slate-900">Your latest five scores</h2>
              <p className="text-slate-600">Entries are shown most recent first and older records roll off automatically.</p>
            </div>

            {scores.length === 0 ? (
              <div className="rounded-3xl bg-slate-50 p-6 text-slate-600">
                No scores yet. Add your first dated entry to start building your draw history.
              </div>
            ) : (
              <ul className="space-y-3">
                {scores.map((entry) => (
                  <li key={entry.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-lg font-semibold text-slate-900">Score {entry.score}</p>
                        <p className="text-sm text-slate-500">{new Date(entry.score_date).toLocaleDateString()}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditScore(entry)}
                          className="rounded-2xl border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-white"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteScore(entry.id)}
                          className="rounded-2xl bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-800"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="mt-8 grid gap-8 xl:grid-cols-[0.9fr_1.1fr]">
          <section className="rounded-[2rem] bg-white p-8 shadow-lg ring-1 ring-slate-100">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-slate-900">Participation summary</h2>
              <p className="text-slate-600">A quick view of how many draw entries you have and what you have won so far.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl bg-slate-50 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Entries</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">{entrySummary?.totalEntries || 0}</p>
              </div>
              <div className="rounded-3xl bg-slate-50 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Winning entries</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">{entrySummary?.winningEntries || 0}</p>
              </div>
              <div className="rounded-3xl bg-slate-50 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Total won</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">${(entrySummary?.totalWon || 0).toFixed(2)}</p>
              </div>
            </div>
          </section>

          <section className="rounded-[2rem] bg-white p-8 shadow-lg ring-1 ring-slate-100">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-slate-900">Recent draw results</h2>
              <p className="text-slate-600">Winning payouts and match counts from your latest recorded draw entries.</p>
            </div>

            {recentEntries.length === 0 ? (
              <div className="rounded-3xl bg-slate-50 p-6 text-slate-600">
                No draw entries recorded yet. Once an admin runs a draw, your participation and winnings will appear here.
              </div>
            ) : (
              <ul className="space-y-3">
                {recentEntries.slice(0, 5).map((entry) => (
                  <li key={entry.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {entry.match_count} match{entry.match_count === 1 ? '' : 'es'} • {entry.prize_tier}
                        </p>
                        <p className="text-sm text-slate-500">{new Date(entry.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-slate-900">${Number(entry.payout || 0).toFixed(2)}</p>
                        <p className="text-sm text-slate-500">{entry.numbers.join(', ')}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="mt-8 grid gap-8 xl:grid-cols-[1fr_1fr]">
          <section className="rounded-[2rem] bg-white p-8 shadow-lg ring-1 ring-slate-100">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-slate-900">Winner verification</h2>
              <p className="text-slate-600">
                If you have a winning entry, submit a short proof summary and an optional proof link so the admin team can review it.
              </p>
            </div>

            {winningEntriesWithoutClaim.length === 0 ? (
              <div className="rounded-3xl bg-slate-50 p-6 text-slate-600">
                No unclaimed winning entries are waiting for proof right now.
              </div>
            ) : (
              <form className="space-y-4" onSubmit={handleSubmitClaim}>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Winning entry</span>
                  <select
                    value={claimEntryId}
                    onChange={(event) => setClaimEntryId(event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Select a winning entry</option>
                    {winningEntriesWithoutClaim.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {new Date(entry.created_at).toLocaleDateString()} - {entry.prize_tier} - ${Number(entry.payout || 0).toFixed(2)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Proof summary</span>
                  <textarea
                    value={proofSummary}
                    onChange={(event) => setProofSummary(event.target.value)}
                    rows={4}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                    placeholder="Describe the screenshot or proof you are submitting."
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Proof link (optional)</span>
                  <input
                    value={proofLink}
                    onChange={(event) => setProofLink(event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                    placeholder="Paste a hosted image or file link"
                  />
                </label>
                <button
                  type="submit"
                  disabled={submittingClaim}
                  className="rounded-2xl bg-indigo-600 px-5 py-3 text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {submittingClaim ? 'Submitting claim...' : 'Submit winner claim'}
                </button>
              </form>
            )}
          </section>

          <section className="rounded-[2rem] bg-white p-8 shadow-lg ring-1 ring-slate-100">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-slate-900">Claim status</h2>
              <p className="text-slate-600">Track whether your winning proof is pending review, approved, rejected, or already paid.</p>
            </div>

            {claims.length === 0 ? (
              <div className="rounded-3xl bg-slate-50 p-6 text-slate-600">
                No winner claims submitted yet.
              </div>
            ) : (
              <ul className="space-y-3">
                {claims.slice(0, 5).map((claim) => (
                  <li key={claim.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col gap-2">
                      <p className="font-semibold text-slate-900">
                        Verification: <span className="capitalize">{claim.verification_status}</span> • Payout: <span className="capitalize">{claim.payout_status}</span>
                      </p>
                      <p className="text-sm text-slate-600">{claim.proof_summary}</p>
                      {claim.proof_link ? (
                        <a href={claim.proof_link} target="_blank" rel="noreferrer" className="text-sm text-indigo-600 hover:text-indigo-800">
                          View proof link
                        </a>
                      ) : null}
                      {claim.admin_notes ? <p className="text-sm text-slate-500">Admin notes: {claim.admin_notes}</p> : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
