import { supabase } from './supabase'
import { useState, useEffect } from 'react'
import { BUILDER_TEXT } from './builderText'
import Choice from './Choice'

// Fields a technician can put on a "Build from scratch" form. Business, service
// date, technician name and signature are always on it, so they are not listed.
// Each entry: [key, kind, label(t, b), help line(t, b)]
export const FIELD_LIBRARY = [
  ['client', 'text', (t) => t.labelClient],
  ['location', 'text', (t) => t.labelLocation],
  ['machine', 'text', (t) => t.labelMachine],
  ['operation', 'operation', (t, b) => b.labelOperation],
  ['nextdue', 'date', (t) => t.labelNext],
  ['sanitizer', 'text', (t) => t.labelSanitizer, (t) => t.phSanitizer],
  ['concentration', 'text', (t) => t.labelConcentration, (t) => t.phConcentration],
  ['contact', 'text', (t) => t.labelContact, (t) => t.phContact],
  ['temp', 'text', (t) => t.labelTemp, (t) => t.phTemp],
  ['visual', 'visual', (t) => t.labelVisual],
  ['parts', 'text', (t) => t.labelParts, (t) => t.phParts],
  ['corrective', 'text', (t) => t.labelCorrective, (t) => t.phCorrective],
  ['photo', 'text', (t) => t.labelPhoto, (t) => t.phPhoto],
  ['initials', 'text', (t) => t.labelInitials],
  ['techId', 'text', (t, b) => b.labelTechId],
  ['phone', 'tel', (t, b) => b.labelPhone],
  ['notes', 'textarea', (t) => t.labelNotes],
]
const LIB = Object.fromEntries(FIELD_LIBRARY.map((f) => [f[0], f]))

export const DEFAULT_LAYOUT = [{ key: 'client' }, { key: 'machine' }, { key: 'notes' }]

const LAYOUT_KEY = 'ssc-builder-layout'
const SAVED_KEY = 'ssc-saved-forms'

const read = (k, fallback) => {
  try {
    const v = JSON.parse(window.localStorage.getItem(k))
    return Array.isArray(v) ? v : fallback
  } catch {
    return fallback
  }
}
const write = (k, v) => {
  try { window.localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage blocked: lasts for this page only */ }
}

// Only keep entries we understand, in case storage holds something odd.
const clean = (layout) => (Array.isArray(layout) ? layout : []).filter((f) =>
  f && typeof f.key === 'string' && (LIB[f.key] || (f.key.startsWith('own-') && typeof f.label === 'string' && f.label.trim())))

export const loadLayout = () => {
  if (typeof window === 'undefined') return DEFAULT_LAYOUT
  const l = clean(read(LAYOUT_KEY, null))
  return l.length || read(LAYOUT_KEY, null) ? l : DEFAULT_LAYOUT
}
export const storeLayout = (layout) => write(LAYOUT_KEY, layout)

export const fieldLabel = (f, t, b) => (LIB[f.key] ? LIB[f.key][2](t, b) : f.label)

// Rows for the certificate and for saving, in the technician's order.
export function customRows(form, layout, t, b, formatDate, lang) {
  return layout.map((f) => {
    const kind = LIB[f.key]?.[1] || 'text'
    let v = form[f.key] || ''
    if (kind === 'date') v = formatDate(v, lang)
    if (kind === 'visual') v = v === 'ok' ? t.visOk : v === 'fail' ? t.visFail : ''
    if (kind === 'operation') v = { clean: t.opClean, disinfect: t.opDisinfect, full: t.opFull }[v] || ''
    return [f.key, fieldLabel(f, t, b), v, kind === 'date']
  })
}

export function FieldInput({ f, form, onChange, t, b, describe, error = null, required = false }) {
  const [key, kind, , ph] = LIB[f.key] || [f.key, 'text']
  const id = `cf-${key}`
  const label = <>{fieldLabel(f, t, b)} {required ? <span className="req">*</span> : <span className="optional">{t.optional}</span>}</>
  const value = form[key] || ''
  const options = {
    visual: [['ok', t.visOk], ['fail', t.visFail]],
    operation: [['clean', t.opClean], ['disinfect', t.opDisinfect], ['full', t.opFull]],
  }[kind]
  if (options) return <Choice name={key} value={value} options={options} onChange={onChange} label={label} />
  const help = ph && ph(t, b)
  const common = { id, name: key, value, onChange, ...describe(key, help) }
  return (
    <div className="field-group">
      <label htmlFor={id}>{label}</label>
      {kind === 'textarea' ? <textarea rows="3" {...common} /> : <input type={kind === 'date' || kind === 'tel' ? kind : 'text'} {...common} />}
      {error}
      {help && <p className="help-text" id={`help-${key}`}>{help}</p>}
    </div>
  )
}

export function Builder({ layout, setLayout, t, lang, session }) {
  const b = BUILDER_TEXT[lang]
  const [pick, setPick] = useState('')
  const [own, setOwn] = useState('')
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(() => (typeof window === 'undefined' ? [] : read(SAVED_KEY, [])))
  const signedIn = !!(session && supabase)

  // Load account templates when signed in; keep localStorage as the offline fallback.
  useEffect(() => {
    if (!signedIn) return
    let cancelled = false
    supabase.from('saved_templates').select('name, layout').order('updated_at', { ascending: false })
      .then(({ data, error }) => {
        if (cancelled || error || !Array.isArray(data)) return
        setSaved(data.map((r) => ({ name: r.name, layout: clean(r.layout) })))
      })
    return () => { cancelled = true }
  }, [signedIn])

  // Persist: account when signed in, otherwise this browser.
  const persist = async (next, nameToSave, layoutToSave) => {
    setSaved(next)
    write(SAVED_KEY, next)
    if (!signedIn) return
    if (nameToSave) {
      await supabase.from('saved_templates').upsert(
        { owner_id: session.user.id, name: nameToSave, layout: layoutToSave, updated_at: new Date().toISOString() },
        { onConflict: 'owner_id,name' }
      )
    }
  }
  const removeFromAccount = async (name) => {
    if (!signedIn) return
    await supabase.from('saved_templates').delete().eq('name', name)
  }
  const [justSaved, setJustSaved] = useState('')
  const [deleted, setDeleted] = useState(null) // { form, index } until undone or replaced

  const update = (next) => { setLayout(next); storeLayout(next); setJustSaved('') }
  const used = new Set(layout.map((f) => f.key))
  const available = FIELD_LIBRARY.filter(([k]) => !used.has(k))

  const move = (i, d) => {
    const next = [...layout]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    update(next)
  }
  const addPick = () => {
    if (!pick) return
    update([...layout, { key: pick }])
    setPick('')
  }
  const addOwn = (e) => {
    e?.preventDefault()
    const label = own.trim().slice(0, 60)
    if (!label) return
    update([...layout, { key: `own-${Date.now().toString(36)}`, label }])
    setOwn('')
  }
  const saveForm = () => {
    const n = name.trim().slice(0, 40)
    if (!n) return
    const next = [{ name: n, layout }, ...saved.filter((s) => s.name !== n)]
    persist(next, n, layout)
    setName('')
    setDeleted(null)
    setJustSaved(n)
  }
  const removeSaved = (n) => {
    const index = saved.findIndex((s) => s.name === n)
    const next = saved.filter((s) => s.name !== n)
    persist(next)
    removeFromAccount(n)
    setJustSaved('')
    if (index >= 0) setDeleted({ form: saved[index], index })
  }
  const undoDelete = () => {
    if (!deleted) return
    const rest = saved.filter((s) => s.name !== deleted.form.name)
    const next = [...rest.slice(0, deleted.index), deleted.form, ...rest.slice(deleted.index)]
    persist(next, deleted.form.name, deleted.form.layout)
    setDeleted(null)
  }
  const same = (a, z) => JSON.stringify(a) === JSON.stringify(z)
  const onEnter = (fn) => (e) => { if (e.key === 'Enter') { e.preventDefault(); fn() } }

  return (
    <fieldset className="form-section builder">
      <legend>{b.legendBuilder}</legend>
      <p className="help-text builder-help">{b.builderHelp}</p>

      <p className="builder-always"><strong>{b.alwaysOn}:</strong> {b.alwaysList}</p>

      <p className="label">{b.yourFields}</p>
      {layout.length === 0 ? (
        <p className="help-text builder-empty">{b.noFields}</p>
      ) : (
        <ol className="builder-list">
          {layout.map((f, i) => {
            const label = fieldLabel(f, t, b)
            return (
              <li key={f.key}>
                <span className="builder-name">{label}{!LIB[f.key] && <span className="builder-tag">{b.ownTag}</span>}</span>
                <span className="builder-tools">
                  <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${b.moveUp}: ${label}`} title={b.moveUp}>↑</button>
                  <button type="button" className="icon-btn" onClick={() => move(i, 1)} disabled={i === layout.length - 1} aria-label={`${b.moveDown}: ${label}`} title={b.moveDown}>↓</button>
                  <button type="button" className="icon-btn icon-remove" onClick={() => update(layout.filter((x) => x.key !== f.key))} aria-label={`${b.remove}: ${label}`} title={b.remove}>×</button>
                </span>
              </li>
            )
          })}
        </ol>
      )}

      {available.length > 0 && (
        <div className="field-group">
          <label htmlFor="builder-pick">{b.labelAddField}</label>
          <div className="inline-add">
            <select id="builder-pick" value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">{b.chooseField}</option>
              {available.map(([k, , lab]) => <option key={k} value={k}>{lab(t, b)}</option>)}
            </select>
            <button type="button" className="btn btn-quiet" onClick={addPick} disabled={!pick}>{b.btnAdd}</button>
          </div>
        </div>
      )}
      <div className="field-group">
        <label htmlFor="builder-own">{b.labelOwnField}</label>
        <div className="inline-add">
          <input type="text" id="builder-own" value={own} maxLength={60} onChange={(e) => setOwn(e.target.value)} onKeyDown={onEnter(addOwn)} aria-describedby="help-builder-own" />
          <button type="button" className="btn btn-quiet" onClick={addOwn} disabled={!own.trim()}>{b.btnAdd}</button>
        </div>
        <p className="help-text" id="help-builder-own">{b.phOwnField}</p>
      </div>

      <div className="builder-saved">
        <p className="label">{b.legendSaved}</p>
        {saved.length === 0 ? (
          <p className="help-text">{b.noSaved}</p>
        ) : (
          <ul className="saved-list">
            {saved.map((s) => (
              <li key={s.name}>
                <span className="builder-name">{s.name}{same(s.layout, layout) && <span className="builder-tag">{b.inUse}</span>}</span>
                <span className="builder-tools">
                  <button type="button" className="link-btn" onClick={() => update(clean(s.layout))}>{b.btnUse}</button>
                  <button type="button" className="link-btn" onClick={() => removeSaved(s.name)}>{b.btnDelete}</button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="field-group">
          <label htmlFor="builder-name">{b.labelSaveAs}</label>
          <div className="inline-add">
            <input type="text" id="builder-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onKeyDown={onEnter(saveForm)} aria-describedby="help-builder-name" />
            <button type="button" className="btn btn-quiet" onClick={saveForm} disabled={!name.trim()}>{b.btnSaveForm}</button>
          </div>
          <p className="help-text" id="help-builder-name">{b.phSaveAs}</p>
          <p className="help-text" role="status">
            {deleted ? <>{b.formDeleted}: {deleted.form.name}. <button type="button" className="link-btn" onClick={undoDelete}>{b.btnUndo}</button> </> : justSaved ? `${b.formSaved}: ${justSaved}. ` : ''}
            {signedIn ? (lang === 'es' ? 'Guardada en su cuenta.' : lang === 'fr' ? 'Enregistré dans votre compte.' : lang === 'de' ? 'In Ihrem Konto gespeichert.' : 'Saved to your account.') : b.savedHelp}
          </p>
        </div>
      </div>
    </fieldset>
  )
}
