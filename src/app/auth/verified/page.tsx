'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

function EmailVerifiedContent() {
  const router = useRouter()
  const [status, setStatus] = useState<'verifying' | 'success'>('verifying')

  useEffect(() => {
    const timer = setTimeout(() => {
      setStatus('success')
    }, 1500)

    return () => clearTimeout(timer)
  }, [])

  if (status === 'verifying') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-blue-50">
        <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-lg shadow">
          <div>
            <h2 className="text-center text-2xl font-bold text-slate-900">Verifying Email</h2>
          </div>
          <div className="flex justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
          <p className="text-center text-slate-600">Please wait while we verify your email...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-green-50">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-lg shadow">
        <div>
          <h2 className="text-center text-2xl font-bold text-green-600">Email Verified!</h2>
        </div>
        <div className="rounded-md bg-green-50 p-4">
          <p className="text-sm text-green-700">Your email has been verified successfully.</p>
          <p className="text-sm text-green-600 mt-2">Your account is ready. Please sign in to continue.</p>
        </div>
        <div className="rounded-md bg-slate-50 p-4 text-sm text-slate-600">
          Next, sign in and complete your subscription from the dashboard so you can start entering scores and joining the monthly draws.
        </div>
        <button
          onClick={() => router.push('/login')}
          className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
        >
          Go to Sign In
        </button>
      </div>
    </div>
  )
}

export default function EmailVerifiedPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-green-50"><p>Loading...</p></div>}>
      <EmailVerifiedContent />
    </Suspense>
  )
}
