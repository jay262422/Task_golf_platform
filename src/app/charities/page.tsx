'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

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

export default function CharitiesPage() {
  const [charities, setCharities] = useState<Charity[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'featured' | 'active'>('all')

  useEffect(() => {
    async function loadCharities() {
      const response = await fetch('/api/charities')
      const result = await response.json()
      if (response.ok) {
        setCharities(result.charities || [])
      }
    }

    void loadCharities()
  }, [])

  const filteredCharities = useMemo(() => {
    return charities.filter((charity) => {
      const haystack = [
        charity.name,
        charity.description,
        charity.impact_summary || '',
        charity.location || '',
        charity.upcoming_event || '',
      ]
        .join(' ')
        .toLowerCase()

      const matchesSearch = !search || haystack.includes(search.toLowerCase())

      if (!matchesSearch) return false
      if (filter === 'featured') return charity.featured
      if (filter === 'active') return charity.active
      return true
    })
  }, [charities, filter, search])

  const featuredCharity = charities.find((charity) => charity.featured) || charities[0]

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#dbeafe_0%,#f8fafc_45%,#ffffff_100%)] py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 rounded-[2rem] bg-white p-10 shadow-xl ring-1 ring-sky-100">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-sky-600">Charity Directory</p>
          <h1 className="mt-3 text-4xl font-semibold text-slate-900">Choose where your subscription makes an impact</h1>
          <p className="mt-3 max-w-3xl text-slate-600">
            Explore the charities inside the platform, understand the story behind each one, and choose the cause that should stay attached to your membership journey.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-[1fr_auto_auto]">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search charities, locations, or events"
              className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-sky-500 focus:outline-none"
            />
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value as 'all' | 'featured' | 'active')}
              className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus:border-sky-500 focus:outline-none"
            >
              <option value="all">All charities</option>
              <option value="featured">Featured only</option>
              <option value="active">Active only</option>
            </select>
            <Link href="/register" className="inline-flex items-center justify-center rounded-2xl bg-indigo-600 px-5 py-3 text-white hover:bg-indigo-700">
              Create account
            </Link>
          </div>
        </div>

        {featuredCharity ? (
          <section className="mb-10 grid gap-6 rounded-[2rem] bg-slate-950 p-8 text-white shadow-2xl lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-300">Featured cause</p>
              <h2 className="mt-3 text-3xl font-semibold">{featuredCharity.name}</h2>
              <p className="mt-4 max-w-2xl text-slate-200">{featuredCharity.description}</p>
              {featuredCharity.impact_summary ? (
                <p className="mt-4 rounded-3xl bg-white/10 p-4 text-sm text-slate-100">{featuredCharity.impact_summary}</p>
              ) : null}
              <div className="mt-6 flex flex-wrap gap-3">
                {featuredCharity.slug ? (
                  <Link href={`/charities/${featuredCharity.slug}`} className="rounded-2xl bg-white px-5 py-3 text-slate-900 hover:bg-slate-100">
                    Read full profile
                  </Link>
                ) : null}
                <Link href={`/register${featuredCharity.name ? `?charity=${encodeURIComponent(featuredCharity.name)}` : ''}`} className="rounded-2xl border border-white/25 bg-white/10 px-5 py-3 hover:bg-white/20">
                  Choose this charity
                </Link>
              </div>
            </div>
            <div
              className="rounded-[1.75rem] bg-white/10 p-6"
              style={
                featuredCharity.image_url
                  ? {
                      backgroundImage: `linear-gradient(180deg, rgba(15, 23, 42, 0.2), rgba(15, 23, 42, 0.65)), url(${featuredCharity.image_url})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }
                  : undefined
              }
            >
              <p className="text-sm uppercase tracking-[0.18em] text-slate-300">Why it matters</p>
              <div className="mt-5 space-y-4 text-sm text-slate-100">
                <p><strong>Location:</strong> {featuredCharity.location || 'Shared impact programme'}</p>
                <p><strong>Upcoming event:</strong> {featuredCharity.upcoming_event || 'No upcoming event listed yet'}</p>
                <p><strong>Direct support:</strong> {featuredCharity.support_url ? 'Available' : 'Inside-platform support only for now'}</p>
              </div>
            </div>
          </section>
        ) : null}

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCharities.map((charity) => (
            <div key={charity.id} className="rounded-[2rem] bg-white p-8 shadow-lg ring-1 ring-slate-100">
              <div className="mb-4 flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                <span>{charity.active ? 'Active' : 'Inactive'}</span>
                {charity.featured ? <span className="text-amber-600">Featured</span> : null}
                {charity.location ? <span>{charity.location}</span> : null}
              </div>
              <h2 className="text-2xl font-semibold text-slate-900">{charity.name}</h2>
              <p className="mt-3 text-slate-600">{charity.description}</p>
              {charity.upcoming_event ? (
                <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  Upcoming event: {charity.upcoming_event}
                </p>
              ) : null}
              <div className="mt-6 flex flex-wrap gap-3">
                {charity.slug ? (
                  <Link href={`/charities/${charity.slug}`} className="inline-flex rounded-2xl border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                    View profile
                  </Link>
                ) : null}
                <Link href={`/register${charity.name ? `?charity=${encodeURIComponent(charity.name)}` : ''}`} className="inline-flex rounded-2xl bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700">
                  Choose this charity
                </Link>
              </div>
            </div>
          ))}
        </div>

        {filteredCharities.length === 0 ? (
          <div className="mt-8 rounded-[2rem] bg-white p-8 text-slate-600 shadow-lg ring-1 ring-slate-100">
            No charities match that search yet. Try another keyword or clear the filter.
          </div>
        ) : null}
      </div>
    </div>
  )
}
