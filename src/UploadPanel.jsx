import { useState, useRef } from 'react'
import { supabase } from './supabase'

const MAX = 15 * 1024 * 1024
const BUCKET = 'old-certificates'

// A date in the file name (2025-06-14, 20250614, 2025_06_14) is a good first guess.
function dateFromName(name) {
  const m = name.match(/(20\d\d)[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])/)
  return m ? `${m[1]}-${m[2]}-${m[3]}` : ''
}

let seq = 0

// Old paper or PDF certificates: one client and machine per batch, a date per file.
export default function UploadPanel({ session, r, known, preset, onClose, onUploaded }) {
  const [client, setClient] = useState(preset?.client || '')
  const [location, setLocation] = useState(preset?.location || '')
  const [machine, setMachine] = useState(preset?.machine || '')
  const [items, setItems] = useState([])
  const [state, setState] = useState({ kind: 'idle' })
  const input = useRef(null)

  const addFiles = (files) => {
    const next = []
    const errors = []
    for (const f of files) {
      if (f.size > MAX) { errors.push(r.upTooBig(f.name)); continue }
      next.push({ id: ++seq, file: f, date: dateFromName(f.name), nextdue: '', oldNumber: '' })
    }
    setItems((list) => [...list, ...next])
    setState(errors.length ? { kind: 'error', text: errors.join(' ') } : { kind: 'idle' })
    if (input.current) input.current.value = ''
  }
  const setItem = (id, patch) => setItems((list) => list.map((it) => (it.id === id ? { ...it, ...patch } : it)))

  // A known client with one location fills it in.
  const pickClient = (v) => {
    setClient(v)
    const locs = [...new Set(known.machines.filter((m) => m.client.trim().toLowerCase() === v.trim().toLowerCase()).map((m) => m.location))]
    if (locs.length === 1 && !location) setLocation(locs[0])
  }
  const machinesHere = known.machines.filter((m) => m.client.trim().toLowerCase() === client.trim().toLowerCase())
  const ready = client.trim() && machine.trim() && items.length && items.every((it) => it.date)

  const upload = async (e) => {
    e.preventDefault()
    if (!ready) { setState({ kind: 'error', text: r.upMissing }); return }
    let done = 0
    const left = []
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      setState({ kind: 'busy', text: r.upProgress(i + 1, items.length) })
      const ext = (it.file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '')
      const path = `${session.user.id}/${crypto.randomUUID()}.${ext}`
      const up = await supabase.storage.from(BUCKET).upload(path, it.file, { contentType: it.file.type || undefined })
      if (up.error) { left.push(it); continue }
      const { error } = await supabase.from('uploaded_records').insert({
        client: client.trim(), location: location.trim(), machine: machine.trim(),
        date: it.date, nextdue: it.nextdue || null, old_number: it.oldNumber.trim(),
        file_path: path, file_name: it.file.name, mime: it.file.type || '', size: it.file.size,
      })
      if (error) { await supabase.storage.from(BUCKET).remove([path]); left.push(it); continue }
      done++
    }
    setItems(left)
    if (done) onUploaded()
    setState(left.length
      ? { kind: 'error', text: left.map((it) => r.upFailed(it.file.name)).join(' ') }
      : { kind: 'done', text: r.upDone(done) })
  }

  const busy = state.kind === 'busy'
  return (
    <form className="upload-panel" onSubmit={upload} aria-labelledby="upload-title">
      <div className="upload-head">
        <h3 className="h3" id="upload-title">{r.upTitle}</h3>
        <button type="button" className="link-btn" onClick={onClose}>{r.upClose}</button>
      </div>
      <p className="help-text">{r.upHelp}</p>

      <fieldset className="upload-shared">
        <legend>{r.upShared}</legend>
        <div className="field-row">
          <div className="field-group">
            <label htmlFor="up-client">{r.upClient} <span className="req">*</span></label>
            <input id="up-client" list="up-clients" value={client} onChange={(e) => pickClient(e.target.value)} required autoComplete="off" />
          </div>
          <div className="field-group">
            <label htmlFor="up-location">{r.upLocation}</label>
            <input id="up-location" list="up-locations" value={location} onChange={(e) => setLocation(e.target.value)} autoComplete="off" />
          </div>
          <div className="field-group">
            <label htmlFor="up-machine">{r.upMachine} <span className="req">*</span></label>
            <input id="up-machine" list="up-machines" value={machine} onChange={(e) => setMachine(e.target.value)} required autoComplete="off" />
          </div>
        </div>
        <datalist id="up-clients">{[...new Set(known.machines.map((m) => m.client))].map((c) => <option key={c} value={c} />)}</datalist>
        <datalist id="up-locations">{[...new Set(machinesHere.map((m) => m.location).filter(Boolean))].map((l) => <option key={l} value={l} />)}</datalist>
        <datalist id="up-machines">{[...new Set(machinesHere.map((m) => m.machine))].map((m) => <option key={m} value={m} />)}</datalist>
      </fieldset>

      <div className="field-group">
        <span className="label">{r.upFiles}</span>
        <label className="upload-drop">
          <input ref={input} type="file" multiple accept="application/pdf,image/*" onChange={(e) => addFiles([...e.target.files])} disabled={busy} />
          <span>{r.upChoose}</span>
        </label>
      </div>

      {items.length > 0 && (
        <ul className="upload-list">
          {items.map((it) => (
            <li key={it.id} className="upload-item">
              <div className="upload-file">
                <span className="upload-name">{it.file.name}</span>
                <span className="help-text num">{Math.max(1, Math.round(it.file.size / 1024))} KB</span>
                <button type="button" className="link-btn" onClick={() => setItems((list) => list.filter((x) => x.id !== it.id))} disabled={busy}>{r.upRemove}</button>
              </div>
              <div className="field-row">
                <div className="field-group">
                  <label htmlFor={`up-date-${it.id}`}>{r.upDate} <span className="req">*</span></label>
                  <input id={`up-date-${it.id}`} type="date" value={it.date} onChange={(e) => setItem(it.id, { date: e.target.value })} required />
                </div>
                <div className="field-group">
                  <label htmlFor={`up-next-${it.id}`}>{r.upNext}</label>
                  <input id={`up-next-${it.id}`} type="date" value={it.nextdue} onChange={(e) => setItem(it.id, { nextdue: e.target.value })} />
                </div>
                <div className="field-group">
                  <label htmlFor={`up-num-${it.id}`}>{r.upOldNumber}</label>
                  <input id={`up-num-${it.id}`} value={it.oldNumber} onChange={(e) => setItem(it.id, { oldNumber: e.target.value })} autoComplete="off" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {state.text && <p className={state.kind === 'error' ? 'save-error' : 'save-status'} role={state.kind === 'error' ? 'alert' : 'status'}>{state.text}</p>}
      {items.length > 0 && <button type="submit" className="btn" disabled={busy}>{r.upSave(items.length)}</button>}
    </form>
  )
}
