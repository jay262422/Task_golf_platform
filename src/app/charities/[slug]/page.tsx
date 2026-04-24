'use client'

import { useEffect, useState } from 'react'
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

export default function CharityProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const [charity, setCharity] = useState<Charity | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadCharity() {
      const { slug } = await params
      const response = await fetch(`/api/charities/${slug}`)
      const result = await response.json()
      if (response.ok) {
        setCharity(result.charity)
      } else {
        setError(result.error || 'Unable to load charity profile')
      }
    }

    void loadCharity()
  }, [params])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-2xl rounded-[2rem] bg-white p-10 shadow-xl">
          <h1 className="text-3xl font-semibold text-slate-900">Charity profile unavailable</h1>
          <p className="mt-3 text-slate-600">{error}</p>
          <Link href="/charities" className="mt-6 inline-flex rounded-2xl bg-indigo-600 px-5 py-3 text-white hover:bg-indigo-700">
            Back to directory
          </Link>
        </div>
      </div>
    )
  }

  if (!charity) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-700">Loading charity profile...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#eff6ff_0%,#ffffff_60%)] py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[2rem] bg-white p-10 shadow-xl ring-1 ring-sky-100">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-600">Charity Profile</p>
          <h1 className="mt-3 text-4xl font-semibold text-slate-900">{charity.name}</h1>
          <p className="mt-4 text-lg leading-8 text-slate-600">{charity.description}</p>

          <div
            className="mt-8 h-56 rounded-[1.75rem] bg-[linear-gradient(135deg,#dbeafe,#e2e8f0)]"
            style={
              charity.image_url
                ? {
                    backgroundImage: `linear-gradient(180deg, rgba(15, 23, 42, 0.18), rgba(15, 23, 42, 0.45)), url(${charity.image_url})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }
                : undefined
            }
          />

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl bg-slate-50 p-6">
              <h2 className="text-xl font-semibold text-slate-900">Impact</h2>
              <p className="mt-3 text-slate-600">{charity.impact_summary || 'Impact summary will be added by the admin team.'}</p>
            </div>
            <div className="rounded-3xl bg-slate-50 p-6">
              <h2 className="text-xl font-semibold text-slate-900">Key details</h2>
              <div className="mt-3 space-y-3 text-slate-600">
                <p><strong>Location:</strong> {charity.location || 'Shared impact programme'}</p>
                <p><strong>Upcoming event:</strong> {charity.upcoming_event || 'No event listed yet'}</p>
                <p><strong>Featured:</strong> {charity.featured ? 'Yes' : 'No'}</p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link href={`/register${charity.name ? `?charity=${encodeURIComponent(charity.name)}` : ''}`} className="rounded-2xl bg-indigo-600 px-5 py-3 text-white hover:bg-indigo-700">
              Choose this charity
            </Link>
            <Link href="/charities" className="rounded-2xl border border-slate-200 px-5 py-3 text-slate-700 hover:bg-slate-50">
              Back to directory
            </Link>
            {charity.support_url ? (
              <a href={charity.support_url} target="_blank" rel="noreferrer" className="rounded-2xl border border-slate-200 px-5 py-3 text-slate-700 hover:bg-slate-50">
                Visit support page
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
