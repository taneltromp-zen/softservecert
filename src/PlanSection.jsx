import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { CONTACT } from './footerText.js'

async function callSubscription(action) {
  const { data } = await supabase.auth.getSession()
  const res = await fetch('/api/subscription', {
    method: action ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${data.session?.access_token}`,
      ...(action ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(action ? { body: JSON.stringify({ action }) } : {}),
  })
  if (!res.ok) throw new Error(`subscription: ${res.status}`)
  return (await res.json()).subscription
}

// Paid plan in the account panel: when it renews or ends, cancel, and undo a cancellation.
export default function PlanSection({ t, formatDate }) {
  const [sub, setSub] = useState(undefined) // undefined = loading, null = can't be managed here
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const status = useRef(null)

  useEffect(() => {
    let open = true
    callSubscription().then((s) => open && setSub(s), () => open && setSub(null))
    return () => { open = false }
  }, [])

  const change = async (action) => {
    setBusy(true)
    setFailed(false)
    try {
      setSub(await callSubscription(action))
      setAsking(false)
      status.current?.focus()
    } catch {
      setFailed(true)
    }
    setBusy(false)
  }

  const email = <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
  if (sub === undefined) return <p className="help-text">{t.planLoading}</p>
  if (sub === null) return <p className="help-text">{t.cancelHelp} {email}.</p>

  const date = formatDate(sub.until)
  return (
    <div className="plan-section">
      <p ref={status} tabIndex={-1} role="status">{(sub.cancelled ? t.planEnds : t.planRenews).replace('{date}', date)}</p>
      {sub.cancelled ? (
        <button type="button" className="btn btn-quiet btn-small" disabled={busy} onClick={() => change('resume')}>{t.btnResumePlan}</button>
      ) : asking ? (
        <div className="plan-confirm" role="group" aria-labelledby="plan-confirm-title">
          <p id="plan-confirm-title"><strong>{t.cancelAsk}</strong></p>
          <p>{t.cancelEffect.replace('{date}', date)}</p>
          <p className="help-text">{t.refundNote} {email}</p>
          <p className="account-plans">
            <button type="button" className="btn btn-small" disabled={busy} onClick={() => change('cancel')}>{t.btnCancelConfirm}</button>
            <button type="button" className="btn btn-quiet btn-small" disabled={busy} autoFocus onClick={() => { setAsking(false); setFailed(false) }}>{t.btnKeepPlan}</button>
          </p>
        </div>
      ) : (
        <button type="button" className="btn btn-quiet btn-small" onClick={() => setAsking(true)}>{t.btnCancelPlan}</button>
      )}
      {failed && <p className="save-error" role="alert">{t.planError} {email}.</p>}
    </div>
  )
}
