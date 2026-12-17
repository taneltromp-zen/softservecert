import { useState, useEffect, useMemo, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from './supabase'
import { RECORDS_TEXT } from './recordsText'
import UploadPanel from './UploadPanel'

// Today in the technician's own time zone, as YYYY-MM-DD.
export function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Whole days from a to b (both YYYY-MM-DD).
export function daysBetween(a, b) {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)
}

const LOCALES = { en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE' }
const fmt = (iso, lang) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || ''
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(LOCALES[lang] || 'en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

const norm = (s) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ')
export const machineKey = (f) => [f.client, f.location, f.machine].map(norm).join('|')
const clientKey = (client, location) => [client, location].map(norm).join('|')

// One machine = all records with the same client, location and machine ID, newest first.
function groupMachines(certs) {
  const map = new Map()
  const other = []
  for (const c of certs) {
    const f = c.fields || {}
    if (f.template === 'custom' || !f.client || !f.machine) { other.push(c); continue }
    const key = machineKey(f)
    if (!map.has(key)) map.set(key, { key, client: f.client, location: f.location || '', machine: f.machine, visits: [] })
    map.get(key).visits.push(c)
  }
  const machines = [...map.values()].map((m) => {
    m.visits.sort((a, b) => (b.fields.date || '').localeCompare(a.fields.date || '') || b.created_at.localeCompare(a.created_at))
    m.last = m.visits[0]
    m.due = m.last.fields.nextdue || ''
    return m
  })
  return { machines, other }
}

function icsEscape(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n')
}

function downloadIcs(items, r, filename) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SoftServeCert//Due dates//EN', 'CALSCALE:GREGORIAN']
  for (const m of items) {
    const start = m.due.replace(/-/g, '')
    const end = new Date(`${m.due}T12:00:00Z`)
    end.setUTCDate(end.getUTCDate() + 1)
    lines.push(
      'BEGIN:VEVENT',
      `UID:${m.key.replace(/[^a-z0-9]+/g, '-')}-${start}@softservecert`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end.toISOString().slice(0, 10).replace(/-/g, '')}`,
      `SUMMARY:${icsEscape(r.calSummary(m.machine, m.client))}`,
      `DESCRIPTION:${icsEscape(r.calDesc(m.last.number))}`,
      ...(m.location ? [`LOCATION:${icsEscape(m.location)}`] : []),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${icsEscape(r.calAlarm(m.machine))}`,
      'TRIGGER:-P3D',
      'END:VALARM',
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  const blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function ContactForm({ contact, onSave, onCancel, r }) {
  const [email, setEmail] = useState(contact?.email || '')
  const [phone, setPhone] = useState(contact?.phone || '')
  const [auto, setAuto] = useState(Boolean(contact?.auto_remind))
  const [state, setState] = useState('idle')
  const submit = async (e) => {
    e.preventDefault()
    setState('saving')
    const ok = await onSave({ email: email.trim(), phone: phone.trim(), auto_remind: auto && Boolean(email.trim()) })
    setState(ok ? 'idle' : 'error')
  }
  return (
    <form className="contact-form" onSubmit={submit}>
      <div className="field-row field-row-2">
        <div className="field-group">
          <label>{r.contactPhone}
            <input type="tel" inputMode="tel" autoComplete="off" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
        </div>
        <div className="field-group">
          <label>{r.contactEmail}
            <input type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        </div>
      </div>
      <label className="check auto-check">
        <input type="checkbox" checked={auto && Boolean(email.trim())} disabled={!email.trim()} onChange={(e) => setAuto(e.target.checked)} />
        <span>{r.autoLabel}</span>
      </label>
      <p className="help-text">{r.contactPrivate}</p>
      <div className="row-actions">
        <button type="submit" className="btn btn-small" disabled={state === 'saving' || (!email.trim() && !phone.trim())}>{r.saveContact}</button>
        <button type="button" className="link-btn" onClick={onCancel}>{r.cancel}</button>
      </div>
      {state === 'error' && <p className="save-error" role="alert">{r.contactError}</p>}
    </form>
  )
}

function DueCard({ m, today, lang, r, t, contact, reminded, onStartVisit, onSaveContact, onLog }) {
  const [editing, setEditing] = useState(false)
  const days = daysBetween(today, m.due)
  const status = days < 0 ? r.overdue(-days) : days === 0 ? r.dueToday : r.dueIn(days)
  const f = m.last.fields
  const sign = [f.tech, f.business].filter(Boolean).join(', ')
  const msgArgs = { client: m.client, machine: m.machine, location: m.location, days, date: fmt(m.due, lang), sign }
  const msg = days < 0 ? r.msgOverdue(msgArgs) : r.msgDue(msgArgs)
  // "?&body=" opens the message prefilled on both iPhone and Android.
  const smsHref = contact?.phone ? `sms:${contact.phone.replace(/[^\d+]/g, '')}?&body=${encodeURIComponent(msg)}` : null
  const mailHref = contact?.email ? `mailto:${contact.email}?subject=${encodeURIComponent(r.msgSubject(m.machine))}&body=${encodeURIComponent(msg)}` : null
  return (
    <li className={`due-card${days < 0 ? ' is-overdue' : days <= 7 ? ' is-soon' : ''}`}>
      <div className="due-head">
        <p className="due-status">{status} <span className="num">· {fmt(m.due, lang)}</span></p>
        <p className="due-machine"><strong>{m.machine}</strong> · {m.client}{m.location ? `, ${m.location}` : ''}</p>
        <p className="due-meta help-text">
          {r.lastVisit}: <span className="num">{fmt(f.date, lang)}</span> ({m.last.number})
          {reminded && <> · {r.reminded} <span className="num">{fmt(reminded.slice(0, 10), lang)}</span></>}
          {contact?.auto_remind && contact.email && <> · {r.autoOn}</>}
        </p>
      </div>
      <div className="row-actions">
        <button type="button" className="btn btn-small" onClick={() => onStartVisit(f)}>{r.btnStart}</button>
        {smsHref && <a className="btn btn-quiet btn-small" href={smsHref} onClick={() => onLog(m, 'sms')}>{r.btnText}</a>}
        {mailHref && <a className="btn btn-quiet btn-small" href={mailHref} onClick={() => onLog(m, 'email')}>{r.btnEmail}</a>}
        <button type="button" className="btn btn-quiet btn-small" onClick={() => { downloadIcs([m], r, `${m.machine.replace(/[^\w-]+/g, '-')}-due.ics`); onLog(m, 'calendar') }}>{r.btnCalendar}</button>
        {!editing && <button type="button" className="link-btn" onClick={() => setEditing(true)}>{contact && (contact.phone || contact.email) ? r.editContact : r.addContact}</button>}
      </div>
      {editing && (
        <ContactForm
          contact={contact}
          r={r}
          onCancel={() => setEditing(false)}
          onSave={async (c) => { const ok = await onSaveContact(m, c); if (ok) setEditing(false); return ok }}
        />
      )}
    </li>
  )
}

function workLabel(f, r, t) {
  if (f.upload) return f.notes || r.uploadedCopy
  if (f.result === 'ok') return r.workOk
  if (f.result === 'deficient') return r.workDeficient + (f.corrective ? `: ${f.corrective}` : '')
  if (f.operation) return { clean: t.opClean, disinfect: t.opDisinfect, full: t.opFull }[f.operation] || ''
  return ''
}

function VisitTable({ visits, lang, r, t, withCode = false, origin, onView, onDelete }) {
  return (
    <table className="visit-table">
      <thead>
        <tr>
          <th scope="col">{r.colDate}</th>
          <th scope="col">{r.colRecord}</th>
          {withCode && <th scope="col">{r.colCode}</th>}
          <th scope="col">{r.colWork}</th>
          <th scope="col">{r.colTech}</th>
          <th scope="col">{r.colNext}</th>
        </tr>
      </thead>
      <tbody>
        {visits.map((c) => (
          <tr key={c.id || c.number} className={c.upload ? 'is-upload' : ''}>
            <td className="num" data-label={r.colDate}>{fmt(c.fields.date, lang)}</td>
            <td className="num" data-label={r.colRecord}>
              {c.upload ? (
                <div>
                  {c.number && <span>{c.number} </span>}
                  <span className="upload-tag">{r.uploaded}</span>
                  {!withCode && (
                    <span className="upload-actions">
                      <button type="button" className="link-btn" onClick={() => onView(c.upload)}>{r.viewFile}</button>
                      <button type="button" className="link-btn link-danger" onClick={() => onDelete(c.upload)}>{r.deleteUpload}</button>
                    </span>
                  )}
                </div>
              ) : withCode ? c.number : <a href={`${origin}/verify?id=${encodeURIComponent(c.number)}&code=${encodeURIComponent(c.code)}`}>{c.number}</a>}
            </td>
            {withCode && <td className="num" data-label={r.colCode}>{c.code || '—'}</td>}
            <td data-label={r.colWork}>{workLabel(c.fields, r, t)}</td>
            <td data-label={r.colTech}>{c.fields.tech || ''}</td>
            <td className="num" data-label={r.colNext}>{fmt(c.fields.nextdue, lang)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// Paper for the inspector: one client's machines (or one machine), every visit, with codes to check them.
function HistoryPrint({ job, lang, r, t, origin }) {
  if (!job) return null
  return createPortal(
    <div className="history-print" id="print-history">
      <h1>{r.printTitle}</h1>
      <p className="hp-client"><strong>{job.client}</strong>{job.location ? `, ${job.location}` : ''}</p>
      {job.machines.map((m) => (
        <section key={m.key} className="hp-machine">
          <h2>{r.printMachineLabel}: {m.machine}</h2>
          <VisitTable visits={m.visits} lang={lang} r={r} t={t} withCode origin={origin} />
        </section>
      ))}
      <p className="hp-foot">{r.printFooter(fmt(todayIso(), lang), `${origin.replace(/^https?:\/\//, '')}/verify`)}</p>
    </div>,
    document.body,
  )
}

export default function Records({ session, lang, t, refreshKey, onStartVisit, onEmptyStart }) {
  const r = RECORDS_TEXT[lang]
  const [tab, setTab] = useState('due')
  const [state, setState] = useState('loading')
  const [certs, setCerts] = useState([])
  const [contacts, setContacts] = useState([])
  const [reminders, setReminders] = useState([])
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [printJob, setPrintJob] = useState(null)
  const [uploads, setUploads] = useState([])
  const [uploadOpen, setUploadOpen] = useState(null) // null = closed, else preset { client, location, machine }
  const today = todayIso()
  const origin = typeof window === 'undefined' ? '' : window.location.origin

  const load = useCallback(async () => {
    setState('loading')
    const [c, k, m, u] = await Promise.all([
      supabase.from('certificates').select('number, code, lang, fields, created_at').order('created_at', { ascending: false }).limit(2000),
      supabase.from('clients').select('client, location, email, phone, auto_remind'),
      supabase.from('reminders').select('machine_key, due, channel, sent_at').order('sent_at', { ascending: false }).limit(2000),
      supabase.from('uploaded_records').select('*').order('date', { ascending: false }).limit(2000),
    ])
    if (c.error) { setState('error'); return }
    setCerts(c.data || [])
    setContacts(k.data || [])
    setReminders(m.data || [])
    setUploads(u.data || [])
    setState('ready')
  }, [])

  useEffect(() => { if (session) load() }, [session?.user?.id, refreshKey, load])

  // Uploaded old certificates sit in the same history as issued ones, marked "Uploaded".
  const all = useMemo(() => [
    ...certs,
    ...uploads.map((x) => ({
      id: x.id, number: x.old_number, code: null, upload: x, created_at: x.created_at,
      fields: { client: x.client, location: x.location, machine: x.machine, date: x.date, nextdue: x.nextdue || '', notes: x.notes, upload: true },
    })),
  ], [certs, uploads])
  const { machines, other } = useMemo(() => groupMachines(all), [all])

  const viewUpload = async (x) => {
    // Open the tab first, so phones don't block it as a pop-up after the wait.
    const w = window.open('', '_blank')
    const { data } = await supabase.storage.from('old-certificates').createSignedUrl(x.file_path, 600)
    if (data?.signedUrl && w) w.location.href = data.signedUrl
    else if (w) w.close()
  }
  const deleteUpload = async (x) => {
    if (!window.confirm(r.confirmDelete(x.file_name || x.old_number || ''))) return
    const { error } = await supabase.from('uploaded_records').delete().eq('id', x.id)
    if (error) return
    await supabase.storage.from('old-certificates').remove([x.file_path])
    setUploads((list) => list.filter((y) => y.id !== x.id))
  }
  const contactFor = (m) => contacts.find((c) => clientKey(c.client, c.location) === clientKey(m.client, m.location))
  const remindedFor = (m) => reminders.find((x) => x.machine_key === m.key && x.due === m.due)?.sent_at

  const withDue = machines.filter((m) => m.due).sort((a, b) => a.due.localeCompare(b.due))
  const shown = showAll ? withDue : withDue.filter((m) => daysBetween(today, m.due) <= 30)
  const groups = [
    [r.groupOverdue, shown.filter((m) => daysBetween(today, m.due) < 0)],
    [r.groupSoon, shown.filter((m) => { const d = daysBetween(today, m.due); return d >= 0 && d <= 7 })],
    [r.groupLater, shown.filter((m) => daysBetween(today, m.due) > 7)],
  ].filter(([, list]) => list.length)

  const saveContact = async (m, c) => {
    const row = { owner_id: session.user.id, client: m.client.trim(), location: m.location.trim(), email: c.email, phone: c.phone, auto_remind: c.auto_remind, updated_at: new Date().toISOString() }
    const { error } = await supabase.from('clients').upsert(row, { onConflict: 'owner_id,client,location' })
    if (error) return false
    setContacts((list) => [...list.filter((x) => clientKey(x.client, x.location) !== clientKey(row.client, row.location)), row])
    return true
  }

  const logReminder = (m, channel) => {
    const row = { machine_key: m.key, due: m.due, channel }
    setReminders((list) => [{ ...row, sent_at: new Date().toISOString() }, ...list])
    supabase.from('reminders').insert(row).then(() => {})
  }

  const printHistory = (job) => {
    setPrintJob(job)
    // Print after the paper has rendered; the class hides the rest of the page.
    setTimeout(() => {
      document.body.classList.add('print-history')
      const done = () => { document.body.classList.remove('print-history'); window.removeEventListener('afterprint', done) }
      // Phones may return from print() before the print sheet closes, so wait for afterprint.
      window.addEventListener('afterprint', done)
      window.print()
    }, 50)
  }

  // History: client → location → machines, filtered by the search box.
  const q = norm(query)
  const match = (m) => !q || [m.client, m.location, m.machine, ...m.visits.map((v) => v.number)].some((s) => norm(s).includes(q))
  const clients = useMemo(() => {
    const map = new Map()
    for (const m of machines) {
      const k = clientKey(m.client, m.location)
      if (!map.has(k)) map.set(k, { key: k, client: m.client, location: m.location, machines: [] })
      map.get(k).machines.push(m)
    }
    return [...map.values()].sort((a, b) => a.client.localeCompare(b.client))
  }, [machines])
  const shownClients = clients.map((c) => ({ ...c, machines: c.machines.filter(match) })).filter((c) => c.machines.length)
  const shownOther = other.filter((c) => !q || norm(c.number).includes(q) || norm(c.fields?.business).includes(q))

  return (
    <section id="records" className="records" aria-labelledby="records-heading">
      <div className="container">
        <h2 id="records-heading">{r.title}</h2>
        <p className="subtitle">{r.sub}</p>
        {uploadOpen && (
          <UploadPanel
            session={session}
            r={r}
            known={{ machines }}
            preset={uploadOpen}
            onClose={() => setUploadOpen(null)}
            onUploaded={() => { setTab('history'); load() }}
          />
        )}

        <div className="records-toolbar">
        <div className="records-tabs" role="tablist" aria-label={r.title}>
          <button type="button" role="tab" id="rtab-due" aria-controls="rpane" aria-selected={tab === 'due'} onClick={() => setTab('due')}>
            {r.tabDue}{withDue.filter((m) => daysBetween(today, m.due) <= 7).length > 0 && <span className="tab-count num">{withDue.filter((m) => daysBetween(today, m.due) <= 7).length}</span>}
          </button>
          <button type="button" role="tab" id="rtab-history" aria-controls="rpane" aria-selected={tab === 'history'} onClick={() => setTab('history')}>{r.tabHistory}</button>
        </div>
        {state === 'ready' && all.length > 0 && !uploadOpen && (
          <button type="button" className="btn btn-quiet btn-small" onClick={() => setUploadOpen({})}>{r.btnUpload}</button>
        )}
        </div>

        <div id="rpane" role="tabpanel" aria-labelledby={tab === 'due' ? 'rtab-due' : 'rtab-history'} className="records-pane">
          {state === 'loading' && <p className="help-text" role="status">{r.loading}</p>}
          {state === 'error' && (
            <p className="save-error" role="alert">{r.loadError} <button type="button" className="link-btn" onClick={load}>{r.retry}</button></p>
          )}
          {state === 'ready' && all.length === 0 && (
            <div className="records-empty">
              <h3 className="h3">{r.emptyTitle}</h3>
              <p>{r.empty}</p>
              <p className="row-actions">
                <button type="button" className="btn" onClick={onEmptyStart}>{r.btnFirst}</button>
                {!uploadOpen && <button type="button" className="btn btn-quiet" onClick={() => setUploadOpen({})}>{r.btnUpload}</button>}
              </p>
            </div>
          )}

          {state === 'ready' && all.length > 0 && tab === 'due' && (
            <>
              {groups.length === 0 && <p className="records-none">{r.noDue}</p>}
              {groups.map(([label, list]) => (
                <div key={label} className="due-group">
                  <h3 className="due-group-title">{label}</h3>
                  <ul className="due-list">
                    {list.map((m) => (
                      <DueCard key={m.key} m={m} today={today} lang={lang} r={r} t={t} contact={contactFor(m)} reminded={remindedFor(m)} onStartVisit={onStartVisit} onSaveContact={saveContact} onLog={logReminder} />
                    ))}
                  </ul>
                </div>
              ))}
              <div className="records-foot">
                {withDue.length > shown.length && <button type="button" className="link-btn" onClick={() => setShowAll(true)}>{r.showAll(withDue.length)}</button>}
                {showAll && <button type="button" className="link-btn" onClick={() => setShowAll(false)}>{r.showLess}</button>}
                {shown.length > 0 && (
                  <p>
                    <button type="button" className="btn btn-quiet btn-small" onClick={() => downloadIcs(shown, r, 'softservecert-due-dates.ics')}>{r.btnCalendarAll}</button>
                    <span className="help-text"> {r.calendarHelp}</span>
                  </p>
                )}
              </div>
            </>
          )}

          {state === 'ready' && all.length > 0 && tab === 'history' && (
            <>
              <div className="field-group records-search">
                <label htmlFor="records-search" className="sr-only">{r.search}</label>
                <input id="records-search" type="search" placeholder={r.search} value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              {shownClients.length === 0 && shownOther.length === 0 && <p className="records-none">{r.noMatch}</p>}
              {shownClients.map((c) => (
                <details key={c.key} className="client-block" open={Boolean(q) || clients.length <= 3}>
                  <summary>
                    <span className="client-name">{c.client}</span>
                    {c.location && <span className="client-loc">{c.location}</span>}
                    <span className="help-text">{r.visits(c.machines.reduce((n, m) => n + m.visits.length, 0))}</span>
                  </summary>
                  {c.machines.length > 1 && (
                    <button type="button" className="link-btn client-print" onClick={() => printHistory(c)}>{r.printClient}</button>
                  )}
                  {c.machines.map((m) => (
                    <div key={m.key} className="machine-block">
                      <div className="machine-head">
                        <h3 className="h3">{m.machine} <span className="help-text">· {r.visits(m.visits.length)}</span></h3>
                        <div className="row-actions">
                          <button type="button" className="btn btn-small" onClick={() => onStartVisit(m.last.fields)}>{r.btnStart}</button>
                          <button type="button" className="btn btn-quiet btn-small" onClick={() => printHistory({ ...c, machines: [m] })}>{r.printMachine}</button>
                          <button type="button" className="link-btn" onClick={() => { setUploadOpen({ client: m.client, location: m.location, machine: m.machine }); window.scrollTo({ top: document.getElementById('records').offsetTop, behavior: 'smooth' }) }}>{r.btnUpload}</button>
                        </div>
                      </div>
                      <div className="table-scroll"><VisitTable visits={m.visits} lang={lang} r={r} t={t} origin={origin} onView={viewUpload} onDelete={deleteUpload} /></div>
                    </div>
                  ))}
                </details>
              ))}
              {shownOther.length > 0 && (
                <details className="client-block">
                  <summary><span className="client-name">{r.otherRecords}</span><span className="help-text">{r.visits(shownOther.length)}</span></summary>
                  <div className="table-scroll"><VisitTable visits={shownOther} lang={lang} r={r} t={t} origin={origin} onView={viewUpload} onDelete={deleteUpload} /></div>
                </details>
              )}
            </>
          )}
        </div>
      </div>
      <HistoryPrint job={printJob} lang={lang} r={r} t={t} origin={origin} />
    </section>
  )
}
