import Link from 'next/link'

const journey = [
  {
    title: 'Choose a cause that feels personal',
    description: 'Start with the charity, not the mechanics. Pick the mission you want your membership to stay attached to.',
  },
  {
    title: 'Verify, sign in, and activate',
    description: 'Confirm your email, sign in clearly, and finish your subscription when you are ready to start participating.',
  },
  {
    title: 'Track scores and share the upside',
    description: 'Keep your latest Stableford scores current, join the next draw, and follow both your results and your chosen cause.',
  },
]

const reasons = [
  {
    eyebrow: 'Charity first',
    title: 'The cause stays visible',
    body: 'Your chosen charity follows you from signup to dashboard so the human reason for the platform does not disappear behind forms and payouts.',
  },
  {
    eyebrow: 'Clear flow',
    title: 'Less confusion, fewer dead ends',
    body: 'The account journey now points you step by step: create account, verify email, sign in, activate subscription, then add scores.',
  },
  {
    eyebrow: 'Member ready',
    title: 'Everything meaningful in one place',
    body: 'Subscription status, score history, draw entries, and winner claims all live inside the same member experience.',
  },
]

export default function Home() {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#eef6ff_0%,#f8fafc_48%,#ffffff_100%)] text-slate-900">
      <header className="border-b border-white/60 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-600">Golf Impact</p>
            <p className="text-sm text-slate-500">Golf, prize draws, and visible charitable purpose</p>
          </div>
          <nav className="flex items-center gap-3">
            <Link href="/charities" className="rounded-2xl px-4 py-2 text-sm text-slate-700 hover:bg-slate-100">
              Charities
            </Link>
            <Link href="/login" className="rounded-2xl px-4 py-2 text-sm text-slate-700 hover:bg-slate-100">
              Sign in
            </Link>
            <Link href="/register" className="rounded-2xl bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              Start your account
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-24">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-sky-600">Charity-led membership</p>
            <h1 className="mt-4 max-w-3xl text-5xl font-semibold leading-tight text-slate-950">
              A golf platform where the cause is part of the experience, not a footnote.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              Join monthly or yearly, choose the charity you want tied to your membership, track your latest scores, and stay ready for each draw without losing the emotional reason you signed up.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/register?plan=monthly" className="rounded-2xl bg-slate-950 px-6 py-3 text-white hover:bg-slate-800">
                Create account
              </Link>
              <Link href="/charities" className="rounded-2xl border border-slate-200 bg-white px-6 py-3 text-slate-700 hover:bg-slate-50">
                Meet the charities
              </Link>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {reasons.map((reason) => (
                <div key={reason.title} className="rounded-[1.75rem] border border-sky-100 bg-white p-5 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-600">{reason.eyebrow}</p>
                  <h2 className="mt-3 text-xl font-semibold text-slate-900">{reason.title}</h2>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{reason.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] border border-sky-100 bg-white p-8 shadow-[0_25px_80px_rgba(37,99,235,0.12)]">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">How the journey works</p>
            <div className="mt-6 space-y-5">
              {journey.map((item, index) => (
                <div key={item.title} className="rounded-3xl bg-slate-50 p-5">
                  <p className="text-sm font-semibold text-sky-700">Step {index + 1}</p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">{item.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white py-16">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
            <div className="rounded-[2rem] border border-slate-100 bg-slate-50 p-8">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Subscriptions</p>
              <h3 className="mt-3 text-2xl font-semibold text-slate-900">Monthly or yearly</h3>
              <p className="mt-3 text-slate-600">Choose a simple subscription path, then complete checkout from your dashboard when your account is ready.</p>
            </div>
            <div className="rounded-[2rem] border border-slate-100 bg-slate-50 p-8">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Scores</p>
              <h3 className="mt-3 text-2xl font-semibold text-slate-900">Last five dated entries</h3>
              <p className="mt-3 text-slate-600">Save Stableford scores with dates, keep your latest five visible, and update mistakes without losing your place.</p>
            </div>
            <div className="rounded-[2rem] border border-slate-100 bg-slate-50 p-8">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Impact</p>
              <h3 className="mt-3 text-2xl font-semibold text-slate-900">Visible across the member flow</h3>
              <p className="mt-3 text-slate-600">Your dashboard keeps your chosen charity and contribution setting in view, so the platform feels anchored to something real.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
