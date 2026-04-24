'use client'

import { Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

function AuthErrorContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const message =
    searchParams.get('error_description') ||
    (searchParams.get('error') ? 'Authentication failed. Please try again.' : 'An error occurred during authentication.')

  return (
    <div className="min-h-screen flex items-center justify-center bg-red-50 px-4">
      <div className="max-w-xl rounded-[2rem] bg-white p-8 shadow-xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-red-500">Auth Problem</p>
        <h2 className="mt-3 text-3xl font-semibold text-slate-900">We could not finish that sign-in step</h2>
        <div className="mt-5 rounded-3xl bg-red-50 p-4">
          <p className="text-sm text-red-700">{message}</p>
        </div>
        <p className="mt-5 text-sm text-slate-600">
          The safest next step is to return to sign in or create a new account and request a fresh verification link.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={() => router.push('/login')}
            className="flex-1 rounded-2xl bg-indigo-600 px-4 py-3 text-white hover:bg-indigo-700"
          >
            Back to Sign In
          </button>
          <button
            onClick={() => router.push('/register')}
            className="flex-1 rounded-2xl border border-indigo-600 px-4 py-3 text-indigo-600 hover:bg-indigo-50"
          >
            Create Account
          </button>
        </div>
      </div>
    </div>
  )
}

export default function AuthErrorPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-red-50"><p>Loading...</p></div>}>
      <AuthErrorContent />
    </Suspense>
  )
}
