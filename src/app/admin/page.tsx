'use client'

import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'

type Session = {
  user: {
    id: string
    email?: string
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
      setSession(session)
    }

    void getSession()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  return session
}

type User = {
  id: string
  email: string
  user_metadata: {
    full_name?: string
    role?: string
    subscription_status?: string
    selected_plan?: string
    charity_selected?: string
    charity_contribution_percent?: number
  }
}

type Draw = {
  id: string
  created_at: string
  winning_numbers: number[]
  total_pool: number
  rollover_amount: number
  status: string
}

type Charity = {
  id: string
  slug?: string | null
  name: string
  description: string
  impact_summary?: string | null
  location?: string | null
  image_url?: string | null
  support_url?: string | null
  upcoming_event?: string | null
  featured: boolean
  active: boolean
}

type AdminSummary = {
  totalUsers: number
  activeSubscribers: number
  totalDraws: number
  totalCharities: number
  winnerCount: number
  totalPrizePool: number
  totalPayouts: number
}

type Winner = {
  id: string
  user_email: string
  numbers: number[]
  match_count: number
  prize_tier: string
  payout: number
  created_at: string
}

type Claim = {
  id: string
  entry_id: string
  user_id: string
  user_email: string
  proof_summary: string
  proof_link?: string | null
  verification_status: string
  payout_status: string
  admin_notes?: string | null
  submitted_at: string
  reviewed_at?: string | null
  paid_at?: string | null
}

const emptyCharityForm = {
  name: '',
  description: '',
  impact_summary: '',
  location: '',
  image_url: '',
  support_url: '',
  upcoming_event: '',
  featured: false,
  active: true,
}

export default function AdminPage() {
  const router = useRouter()
  const session = useSession()
  const [isAdmin, setIsAdmin] = useState(false)
  const [users, setUsers] = useState<User[]>([])
  const [draws, setDraws] = useState<Draw[]>([])
  const [charities, setCharities] = useState<Charity[]>([])
  const [summary, setSummary] = useState<AdminSummary | null>(null)
  const [winners, setWinners] = useState<Winner[]>([])
  const [claims, setClaims] = useState<Claim[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [userForm, setUserForm] = useState({
    full_name: '',
    selected_plan: 'monthly',
    charity_selected: '',
    role: 'subscriber',
    subscription_status: 'pending',
    charity_contribution_percent: 10,
  })
  const [savingUser, setSavingUser] = useState(false)
  const [editingCharityId, setEditingCharityId] = useState<string | null>(null)
  const [charityForm, setCharityForm] = useState(emptyCharityForm)
  const [savingCharity, setSavingCharity] = useState(false)

  const authHeader = () => ({ Authorization: `Bearer ${session?.access_token}` })

  const editableUser = useMemo(
    () => users.find((user) => user.id === editingUserId) || null,
    [editingUserId, users]
  )

  async function fetchAdminRole() {
    const response = await fetch('/api/admin/role', { headers: authHeader() })
    const result = await response.json()
    if (!response.ok || result.role !== 'admin') {
      setIsAdmin(false)
      setMessage('Admin access is required to view this page.')
      return false
    }
    setIsAdmin(true)
    return true
  }

  async function fetchUsers() {
    const response = await fetch('/api/admin/users', { headers: authHeader() })
    const result = await response.json()
    if (response.ok) {
      setUsers(result.users || [])
    }
  }

  async function fetchDraws() {
    const response = await fetch('/api/admin/draws', { headers: authHeader() })
    const result = await response.json()
    if (response.ok) {
      setDraws(result.draws || [])
    }
  }

  async function fetchCharities() {
    const response = await fetch('/api/admin/charities', { headers: authHeader() })
    const result = await response.json()
    if (response.ok) {
      setCharities(result.charities || [])
    }
  }

  async function fetchSummary() {
    const response = await fetch('/api/admin/summary', { headers: authHeader() })
    const result = await response.json()
    if (response.ok) {
      setSummary(result.summary || null)
    }
  }

  async function fetchWinners() {
    const response = await fetch('/api/admin/winners', { headers: authHeader() })
    const result = await response.json()
    if (response.ok) {
      setWinners(result.winners || [])
    }
  }

  async function fetchClaims() {
    const response = await fetch('/api/admin/claims', { headers: authHeader() })
    const result = await response.json()
    if (response.ok) {
      setClaims(result.claims || [])
    }
  }

  const loadAdminData = useEffectEvent(async () => {
    setLoading(true)
    const isAdminUser = await fetchAdminRole()
    if (!isAdminUser) {
      setLoading(false)
      return
    }
    await Promise.all([fetchUsers(), fetchDraws(), fetchCharities(), fetchSummary(), fetchWinners(), fetchClaims()])
    setLoading(false)
  })

  const createDraw = async () => {
    setMessage('Running the monthly draw...')
    const response = await fetch('/api/admin/draws', {
      method: 'POST',
      headers: {
        ...authHeader(),
        'Content-Type': 'application/json',
      },
    })
    const result = await response.json()
    if (response.ok) {
      setMessage('Draw published successfully. Notification emails were queued where configured.')
      await Promise.all([fetchDraws(), fetchWinners(), fetchSummary()])
    } else {
      setMessage(result.error || 'Unable to create draw')
    }
  }

  useEffect(() => {
    if (session === undefined) return
    if (session === null) {
      router.push('/login')
      return
    }
    const timer = setTimeout(() => {
      void loadAdminData()
    }, 0)

    return () => clearTimeout(timer)
  }, [session, router])

  const beginEditUser = (user: User) => {
    setEditingUserId(user.id)
    setUserForm({
      full_name: user.user_metadata?.full_name || '',
      selected_plan: user.user_metadata?.selected_plan || 'monthly',
      charity_selected: user.user_metadata?.charity_selected || '',
      role: user.user_metadata?.role || 'subscriber',
      subscription_status: user.user_metadata?.subscription_status || 'pending',
      charity_contribution_percent: Number(user.user_metadata?.charity_contribution_percent || 10),
    })
  }

  const saveUserProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editingUserId) return

    setSavingUser(true)
    const response = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: {
        ...authHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId: editingUserId,
        updates: {
          full_name: userForm.full_name.trim(),
          selected_plan: userForm.selected_plan,
          charity_selected: userForm.charity_selected,
          role: userForm.role,
          subscription_status: userForm.subscription_status,
          charity_contribution_percent: Number(userForm.charity_contribution_percent),
        },
      }),
    })

    const result = await response.json()
    if (response.ok) {
      setUsers((prev) => prev.map((user) => (user.id === editingUserId ? result.user : user)))
      setMessage('User profile updated successfully.')
      setEditingUserId(null)
      await fetchSummary()
    } else {
      setMessage(result.error || 'Unable to update user')
    }
    setSavingUser(false)
  }

  const toggleUserStatus = async (user: User) => {
    const newStatus = user.user_metadata.subscription_status === 'active' ? 'inactive' : 'active'
    const response = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: {
        ...authHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId: user.id, updates: { subscription_status: newStatus } }),
    })
    const result = await response.json()
    if (response.ok) {
      setUsers((prev) => prev.map((item) => (item.id === user.id ? result.user : item)))
      setMessage('User subscription status updated')
      await fetchSummary()
    } else {
      setMessage(result.error || 'Unable to update user')
    }
  }

  const beginEditCharity = (charity: Charity) => {
    setEditingCharityId(charity.id)
    setCharityForm({
      name: charity.name,
      description: charity.description,
      impact_summary: charity.impact_summary || '',
      location: charity.location || '',
      image_url: charity.image_url || '',
      support_url: charity.support_url || '',
      upcoming_event: charity.upcoming_event || '',
      featured: charity.featured,
      active: charity.active,
    })
  }

  const saveCharity = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSavingCharity(true)

    const payload = {
      ...charityForm,
      name: charityForm.name.trim(),
      description: charityForm.description.trim(),
    }

    const response = await fetch('/api/admin/charities', {
      method: editingCharityId ? 'PATCH' : 'POST',
      headers: {
        ...authHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(editingCharityId ? { id: editingCharityId, updates: payload } : payload),
    })

    const result = await response.json()
    if (response.ok) {
      setMessage(editingCharityId ? 'Charity updated successfully.' : 'Charity created successfully.')
      setEditingCharityId(null)
      setCharityForm(emptyCharityForm)
      await Promise.all([fetchCharities(), fetchSummary()])
    } else {
      setMessage(result.error || 'Unable to save charity')
    }

    setSavingCharity(false)
  }

  const toggleCharityActive = async (charity: Charity) => {
    const response = await fetch('/api/admin/charities', {
      method: 'PATCH',
      headers: {
        ...authHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ id: charity.id, updates: { active: !charity.active } }),
    })
    const result = await response.json()
    if (response.ok) {
      setCharities((prev) => prev.map((item) => (item.id === charity.id ? result.charity : item)))
      setMessage('Charity updated successfully')
      await fetchSummary()
    } else {
      setMessage(result.error || 'Unable to update charity')
    }
  }

  const updateClaim = async (
    claim: Claim,
    updates: { verificationStatus?: string; payoutStatus?: string; adminNotes?: string | null }
  ) => {
    const response = await fetch('/api/admin/claims', {
      method: 'PATCH',
      headers: {
        ...authHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        id: claim.id,
        verificationStatus: updates.verificationStatus,
        payoutStatus: updates.payoutStatus,
        adminNotes: updates.adminNotes ?? claim.admin_notes ?? null,
      }),
    })

    const result = await response.json()
    if (response.ok) {
      setClaims((prev) => prev.map((item) => (item.id === claim.id ? result.claim : item)))
      setMessage('Winner claim updated successfully. Email notification sent when provider settings are present.')
    } else {
      setMessage(result.error || 'Unable to update claim')
    }
  }

  if (loading || session === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-700">Loading admin tools...</p>
      </div>
    )
  }

  if (!session) {
    return null
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-2xl rounded-3xl bg-white p-10 shadow-xl">
          <h1 className="mb-3 text-3xl font-semibold text-slate-900">Access denied</h1>
          <p className="text-slate-600">{message || 'You do not have permission to view this page.'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#eff6ff_0%,#f8fafc_45%,#ffffff_100%)] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 overflow-hidden rounded-[2rem] bg-white shadow-xl">
          <div className="bg-[radial-gradient(circle_at_top_left,#dbeafe,transparent_35%),radial-gradient(circle_at_top_right,#fde68a,transparent_28%),linear-gradient(135deg,#0f172a,#1d4ed8)] px-10 py-10 text-white">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-100">Administrator</p>
            <h1 className="mt-4 text-4xl font-semibold">Admin control center</h1>
            <p className="mt-3 max-w-3xl text-sky-50">
              Manage users, align charities with the public story, publish draws, and keep the subscriber experience feeling intentional from start to payout.
            </p>
          </div>
          <div className="px-10 py-5">
            {message ? <p className="rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-700">{message}</p> : null}
          </div>
        </div>

        {summary ? (
          <section className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-3xl bg-white p-6 shadow-lg">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Users</p>
              <p className="mt-2 text-3xl font-semibold text-slate-900">{summary.totalUsers}</p>
              <p className="mt-1 text-sm text-slate-500">{summary.activeSubscribers} active subscribers</p>
            </div>
            <div className="rounded-3xl bg-white p-6 shadow-lg">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Draws</p>
              <p className="mt-2 text-3xl font-semibold text-slate-900">{summary.totalDraws}</p>
              <p className="mt-1 text-sm text-slate-500">Prize pool ${summary.totalPrizePool.toFixed(2)}</p>
            </div>
            <div className="rounded-3xl bg-white p-6 shadow-lg">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Charities</p>
              <p className="mt-2 text-3xl font-semibold text-slate-900">{summary.totalCharities}</p>
              <p className="mt-1 text-sm text-slate-500">Current partner listings</p>
            </div>
            <div className="rounded-3xl bg-white p-6 shadow-lg">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Winners</p>
              <p className="mt-2 text-3xl font-semibold text-slate-900">{summary.winnerCount}</p>
              <p className="mt-1 text-sm text-slate-500">Total payouts ${summary.totalPayouts.toFixed(2)}</p>
            </div>
          </section>
        ) : null}

        <div className="mb-8 grid gap-8 xl:grid-cols-[1.05fr_0.95fr]">
          <section className="rounded-3xl bg-white p-8 shadow-lg">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">Draw management</h2>
                <p className="text-slate-600">Run the monthly draw and trigger participant emails when provider settings are configured.</p>
              </div>
              <button onClick={createDraw} className="rounded-2xl bg-indigo-600 px-6 py-3 text-white hover:bg-indigo-700">
                Run monthly draw
              </button>
            </div>

            <div className="space-y-4">
              {draws.length === 0 ? (
                <p className="text-slate-600">No draws have been created yet.</p>
              ) : (
                draws.slice(0, 5).map((draw) => (
                  <div key={draw.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm text-slate-500">{new Date(draw.created_at).toLocaleDateString()}</p>
                        <h3 className="text-lg font-semibold text-slate-900">Draw {draw.id}</h3>
                      </div>
                      <div className="text-right">
                        <p className="text-slate-700">Pool: ${draw.total_pool.toFixed(2)}</p>
                        <p className="text-slate-500">Rollover: ${draw.rollover_amount.toFixed(2)}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {draw.winning_numbers.map((number) => (
                        <span key={number} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
                          {number}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-3xl bg-white p-8 shadow-lg">
            <div className="mb-5">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-600">Public charity story</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">Create or refine a charity profile</h2>
              <p className="text-slate-600">This feeds the public directory, the signup flow, and the subscriber dashboard.</p>
            </div>
            <form className="grid gap-4 md:grid-cols-2" onSubmit={saveCharity}>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Name</span>
                <input
                  value={charityForm.name}
                  onChange={(event) => setCharityForm((prev) => ({ ...prev, name: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                  required
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Location</span>
                <input
                  value={charityForm.location}
                  onChange={(event) => setCharityForm((prev) => ({ ...prev, location: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                />
              </label>
              <label className="block md:col-span-2">
                <span className="mb-2 block text-sm font-medium text-slate-700">Description</span>
                <textarea
                  value={charityForm.description}
                  onChange={(event) => setCharityForm((prev) => ({ ...prev, description: event.target.value }))}
                  rows={3}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                  required
                />
              </label>
              <label className="block md:col-span-2">
                <span className="mb-2 block text-sm font-medium text-slate-700">Impact summary</span>
                <textarea
                  value={charityForm.impact_summary}
                  onChange={(event) => setCharityForm((prev) => ({ ...prev, impact_summary: event.target.value }))}
                  rows={3}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Image URL</span>
                <input
                  value={charityForm.image_url}
                  onChange={(event) => setCharityForm((prev) => ({ ...prev, image_url: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Support URL</span>
                <input
                  value={charityForm.support_url}
                  onChange={(event) => setCharityForm((prev) => ({ ...prev, support_url: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                />
              </label>
              <label className="block md:col-span-2">
                <span className="mb-2 block text-sm font-medium text-slate-700">Upcoming event</span>
                <input
                  value={charityForm.upcoming_event}
                  onChange={(event) => setCharityForm((prev) => ({ ...prev, upcoming_event: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-indigo-500 focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={charityForm.featured}
                  onChange={(event) => setCharityForm((prev) => ({ ...prev, featured: event.target.checked }))}
                />
                Featured charity
              </label>
              <label className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={charityForm.active}
                  onChange={(event) => setCharityForm((prev) => ({ ...prev, active: event.target.checked }))}
                />
                Active in public pages
              </label>
              <div className="md:col-span-2 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={savingCharity}
                  className="rounded-2xl bg-indigo-600 px-5 py-3 text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {savingCharity ? 'Saving...' : editingCharityId ? 'Update charity' : 'Create charity'}
                </button>
                {editingCharityId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCharityId(null)
                      setCharityForm(emptyCharityForm)
                    }}
                    className="rounded-2xl border border-slate-200 px-5 py-3 text-slate-700 hover:bg-slate-50"
                  >
                    Cancel edit
                  </button>
                ) : null}
              </div>
            </form>
          </section>
        </div>

        <div className="grid gap-8 xl:grid-cols-[1fr_1fr]">
          <section className="rounded-3xl bg-white p-8 shadow-lg">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-slate-900">Subscriber roster</h2>
              <p className="text-slate-600">Adjust a member profile, plan, role, charity, and contribution percentage without leaving the admin console.</p>
            </div>

            {editableUser ? (
              <form className="mb-6 grid gap-4 rounded-3xl border border-indigo-100 bg-indigo-50 p-5" onSubmit={saveUserProfile}>
                <h3 className="text-lg font-semibold text-slate-900">Editing {editableUser.email}</h3>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Full name</span>
                  <input
                    value={userForm.full_name}
                    onChange={(event) => setUserForm((prev) => ({ ...prev, full_name: event.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 focus:border-indigo-500 focus:outline-none"
                  />
                </label>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-700">Plan</span>
                    <select
                      value={userForm.selected_plan}
                      onChange={(event) => setUserForm((prev) => ({ ...prev, selected_plan: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-700">Role</span>
                    <select
                      value={userForm.role}
                      onChange={(event) => setUserForm((prev) => ({ ...prev, role: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="subscriber">Subscriber</option>
                      <option value="admin">Admin</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-700">Subscription status</span>
                    <select
                      value={userForm.subscription_status}
                      onChange={(event) => setUserForm((prev) => ({ ...prev, subscription_status: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="pending">Pending</option>
                      <option value="active">Active</option>
                      <option value="trialing">Trialing</option>
                      <option value="inactive">Inactive</option>
                      <option value="canceled">Canceled</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-700">Charity contribution %</span>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={userForm.charity_contribution_percent}
                      onChange={(event) => setUserForm((prev) => ({ ...prev, charity_contribution_percent: Number(event.target.value) }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 focus:border-indigo-500 focus:outline-none"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Selected charity</span>
                  <select
                    value={userForm.charity_selected}
                    onChange={(event) => setUserForm((prev) => ({ ...prev, charity_selected: event.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Select charity</option>
                    {charities.map((charity) => (
                      <option key={charity.id} value={charity.name}>
                        {charity.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={savingUser}
                    className="rounded-2xl bg-indigo-600 px-5 py-3 text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                  >
                    {savingUser ? 'Saving...' : 'Save user changes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingUserId(null)}
                    className="rounded-2xl border border-slate-200 px-5 py-3 text-slate-700 hover:bg-white"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : null}

            {users.length === 0 ? (
              <p className="text-slate-600">No subscriber records found.</p>
            ) : (
              <div className="space-y-3">
                {users.slice(0, 8).map((user) => (
                  <div key={user.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-slate-900">{user.user_metadata?.full_name || user.email}</p>
                        <p className="text-sm text-slate-500">{user.email}</p>
                        <p className="text-sm text-slate-500">
                          Plan: {user.user_metadata?.selected_plan || 'unknown'} | Charity: {user.user_metadata?.charity_selected || 'none'}
                        </p>
                        <p className="text-sm text-slate-500">
                          Role: {user.user_metadata?.role || 'subscriber'} | Contribution: {Number(user.user_metadata?.charity_contribution_percent || 10)}%
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => beginEditUser(user)}
                          className="rounded-2xl border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-white"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => void toggleUserStatus(user)}
                          className="rounded-2xl bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700"
                        >
                          {user.user_metadata?.subscription_status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-8">
            <div className="rounded-3xl bg-white p-8 shadow-lg">
              <h2 className="mb-4 text-2xl font-semibold text-slate-900">Charity management</h2>
              {charities.length === 0 ? (
                <p className="text-slate-600">No charities available.</p>
              ) : (
                <div className="space-y-3">
                  {charities.slice(0, 6).map((charity) => (
                    <div key={charity.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-slate-900">{charity.name}</p>
                          <p className="text-sm text-slate-500">{charity.description}</p>
                          <p className="text-sm text-slate-500">
                            {charity.location || 'Shared impact programme'} | {charity.featured ? 'Featured' : 'Standard listing'}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => beginEditCharity(charity)}
                            className="rounded-2xl border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-white"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => void toggleCharityActive(charity)}
                            className="rounded-2xl bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700"
                          >
                            {charity.active ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl bg-white p-8 shadow-lg">
              <h2 className="mb-4 text-2xl font-semibold text-slate-900">Recent winners</h2>
              {winners.length === 0 ? (
                <p className="text-slate-600">No paid or winning entries recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {winners.slice(0, 5).map((winner) => (
                    <div key={winner.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-slate-900">{winner.user_email}</p>
                          <p className="text-sm text-slate-500">
                            {winner.prize_tier} tier • {winner.match_count} matches
                          </p>
                          <p className="text-sm text-slate-500">{winner.numbers.join(', ')}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-slate-900">${winner.payout.toFixed(2)}</p>
                          <p className="text-sm text-slate-500">{new Date(winner.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl bg-white p-8 shadow-lg">
              <h2 className="mb-4 text-2xl font-semibold text-slate-900">Winner claims</h2>
              {claims.length === 0 ? (
                <p className="text-slate-600">No winner claims submitted yet.</p>
              ) : (
                <div className="space-y-3">
                  {claims.slice(0, 6).map((claim) => (
                    <div key={claim.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-slate-900">{claim.user_email}</p>
                            <p className="text-sm text-slate-500">
                              Verification: {claim.verification_status} • Payout: {claim.payout_status}
                            </p>
                            <p className="mt-2 text-sm text-slate-600">{claim.proof_summary}</p>
                            {claim.proof_link ? (
                              <a href={claim.proof_link} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-indigo-600 hover:text-indigo-800">
                                Open proof link
                              </a>
                            ) : null}
                            {claim.admin_notes ? <p className="mt-2 text-sm text-slate-500">Notes: {claim.admin_notes}</p> : null}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => void updateClaim(claim, { verificationStatus: 'approved' })}
                              className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => void updateClaim(claim, { verificationStatus: 'rejected' })}
                              className="rounded-2xl bg-amber-600 px-4 py-2 text-sm text-white hover:bg-amber-700"
                            >
                              Reject
                            </button>
                            <button
                              onClick={() => void updateClaim(claim, { payoutStatus: 'paid' })}
                              className="rounded-2xl bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-800"
                            >
                              Mark paid
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
