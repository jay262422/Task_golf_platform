type EmailPayload = {
  to: string
  subject: string
  html: string
  text: string
}

const resendApiKey = process.env.RESEND_API_KEY
const emailFrom = process.env.EMAIL_FROM || 'Golf Impact <no-reply@golfimpact.local>'

async function sendEmail(payload: EmailPayload) {
  if (!resendApiKey) {
    console.log(`[email skipped] ${payload.subject} -> ${payload.to}`)
    return
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: emailFrom,
      to: [payload.to],
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    console.error('Email send failed:', errorText)
  }
}

export async function notifySubscriptionStatusUpdated(email: string, status: string, plan: string) {
  await sendEmail({
    to: email,
    subject: `Subscription update: ${status}`,
    text: `Your ${plan} subscription status is now ${status}. Sign in to your dashboard for the latest account details.`,
    html: `<p>Your <strong>${plan}</strong> subscription status is now <strong>${status}</strong>.</p><p>Sign in to your dashboard for the latest account details.</p>`,
  })
}

export async function notifyDrawPublished(email: string, winningNumbers: number[], payout: number) {
  const subject = payout > 0 ? 'You have a winning draw result' : 'Monthly draw results are live'
  const outcome =
    payout > 0
      ? `You have a winning draw result with a current payout of $${payout.toFixed(2)}.`
      : 'The latest monthly draw results are now available in your dashboard.'

  await sendEmail({
    to: email,
    subject,
    text: `${outcome} Winning numbers: ${winningNumbers.join(', ')}.`,
    html: `<p>${outcome}</p><p>Winning numbers: <strong>${winningNumbers.join(', ')}</strong></p>`,
  })
}

export async function notifyClaimStatusUpdated(
  email: string,
  verificationStatus: string,
  payoutStatus: string,
  adminNotes?: string | null
) {
  await sendEmail({
    to: email,
    subject: 'Winner claim update',
    text: `Your winner claim status is now verification=${verificationStatus}, payout=${payoutStatus}.${adminNotes ? ` Notes: ${adminNotes}` : ''}`,
    html: `<p>Your winner claim status is now <strong>verification=${verificationStatus}</strong> and <strong>payout=${payoutStatus}</strong>.</p>${adminNotes ? `<p>Admin notes: ${adminNotes}</p>` : ''}`,
  })
}
