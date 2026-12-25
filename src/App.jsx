import { FOOTER_TEXT, HOME, LANG_NAMES, shareLinks, rulePagesFor, guidePagesFor, SHARE_ICONS, CONTACT } from './footerText.js'
import { useState, useEffect, useRef } from 'react'
import { translations } from './translations'
import { supabase } from './supabase'
import { STATE_TEXT as st, ruleFor, stateName, addDays, stepsFor, isProvince, otherStepLabel, basisOptions, defaultBasis, basisFits, intervalLimit } from './stateRules'
import StatePicker from './StatePicker'
import QRCode from 'qrcode'
import { Builder, FieldInput, customRows, loadLayout, DEFAULT_LAYOUT } from './FormBuilder'
import { BUILDER_TEXT } from './builderText'
import PlanSection from './PlanSection'
import Records, { todayIso, daysBetween } from './Records'
import { RECORDS_TEXT } from './recordsText'


// Tiny fuzzy match for the country rules search (Levenshtein).
function levenshtein(a, b) {
  const m = a.length, n = b.length
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    }
  }
  return dp[m][n]
}

const SEARCH_ITEMS = [
  { labels: { en: 'United States', es: 'Estados Unidos', fr: 'États-Unis', de: 'Vereinigte Staaten' }, aliases: ['usa', 'us', 'america'], paths: { en: '/us-soft-serve-cleaning-rules' } },
  { labels: { en: 'Canada', es: 'Canadá', fr: 'Canada', de: 'Kanada' }, aliases: ['canadá', 'kanada', 'quebec', 'québec', 'ontario'], paths: { en: '/ca-soft-serve-cleaning-rules', fr: '/fr-ca/regles-nettoyage-machines-creme-glacee-molle' } },
  { labels: { en: 'United Kingdom', es: 'Reino Unido', fr: 'Royaume-Uni', de: 'Vereinigtes Königreich' }, aliases: ['uk', 'britain', 'england'], paths: { en: '/uk-soft-serve-cleaning' } },
  { labels: { en: 'Spain', es: 'España', fr: 'Espagne', de: 'Spanien' }, aliases: ['españa', 'spain'], paths: { en: '/es/normas-limpieza-maquinas-helado-soft', es: '/es/normas-limpieza-maquinas-helado-soft' } },
  { labels: { en: 'France', es: 'Francia', fr: 'France', de: 'Frankreich' }, aliases: ['francia', 'frankreich'], paths: { en: '/fr/regles-nettoyage-machines-glace-italienne', fr: '/fr/regles-nettoyage-machines-glace-italienne' } },
  { labels: { en: 'Germany', es: 'Alemania', fr: 'Allemagne', de: 'Deutschland' }, aliases: ['alemania', 'allemagne', 'deutschland'], paths: { en: '/de/softeis-maschinen-reinigung-vorschriften', de: '/de/softeis-maschinen-reinigung-vorschriften' } },
  { labels: { en: 'European Union', es: 'Unión Europea', fr: 'Union européenne', de: 'Europäische Union' }, aliases: ['eu'], paths: { en: '/eu-soft-serve-cleaning-rules' } },
  { labels: { en: 'Cleaning checklist', es: 'Lista de limpieza', fr: 'Liste de nettoyage', de: 'Reinigungscheckliste' }, aliases: ['checklist', 'checkliste', 'lista'], paths: { en: '/soft-serve-cleaning-checklist', es: '/es/lista-limpieza-soft-serve', fr: '/fr/liste-nettoyage-soft-serve', de: '/de/reinigungscheckliste-soft-serve' } },
  { labels: { en: 'What inspectors look for', es: 'Qué buscan los inspectores', fr: 'Ce que recherchent les inspecteurs', de: 'Was Inspektoren prüfen' }, aliases: ['inspectors', 'inspectores', 'inspecteurs', 'inspektoren'], paths: { en: '/what-inspectors-look-for', es: '/es/que-buscan-los-inspectores', fr: '/fr/ce-que-recherchent-les-inspecteurs', de: '/de/was-inspektoren-pruefen' } },
  { labels: { en: 'How to verify a certificate', es: 'Cómo verificar un certificado', fr: 'Comment vérifier un certificat', de: 'Zertifikat verifizieren' }, aliases: ['verify', 'verificar', 'vérifier', 'verifizieren', 'qr'], paths: { en: '/how-to-verify-certificate', es: '/es/como-verificar-certificado', fr: '/fr/comment-verifier-un-certificat', de: '/de/zertifikat-verifizieren' } },
  { labels: { en: 'Soft-serve vs frozen yogurt', es: 'Soft-serve vs yogur helado', fr: 'Soft-serve vs yaourt glacé', de: 'Soft-Serve vs Frozen Yogurt' }, aliases: ['yogurt', 'yogur', 'yaourt'], paths: { en: '/soft-serve-vs-frozen-yogurt-cleaning', es: '/es/diferencias-soft-serve-yogurt-helado', fr: '/fr/differences-soft-serve-yaourt-glace', de: '/de/unterschiede-soft-serve-frozen-yogurt' } },
  { labels: { en: 'Heat-treatment machines', es: 'Máquinas de tratamiento térmico', fr: 'Machines à traitement thermique', de: 'Wärmebehandlungsmaschinen' }, aliases: ['heat', 'térmico', 'thermique', 'wärme'], paths: { en: '/heat-treatment-soft-serve-machines', es: '/es/maquinas-tratamiento-termico', fr: '/fr/machines-traitement-thermique', de: '/de/waermebehandlungs-soft-serve-maschinen' } },
  { labels: { en: 'HACCP principles', es: 'Principios HACCP', fr: 'Principes HACCP', de: 'HACCP-Grundsätze' }, aliases: ['haccp'], paths: { en: '/haccp-soft-serve', es: '/es/haccp-soft-serve', fr: '/fr/haccp-soft-serve', de: '/de/haccp-soft-serve' } },
  { labels: { en: 'ISO 22000', es: 'ISO 22000', fr: 'ISO 22000', de: 'ISO 22000' }, aliases: ['iso', '22000'], paths: { en: '/iso-22000-soft-serve', es: '/es/iso-22000-soft-serve', fr: '/fr/iso-22000-soft-serve', de: '/de/iso-22000-soft-serve' } },
  { labels: { en: 'Australia', es: 'Australia', fr: 'Australie', de: 'Australien' }, aliases: ['au', 'oz', 'fsanz'], paths: { en: '/au-soft-serve-cleaning' } },
  { labels: { en: 'ISO 22002 prerequisite programmes', es: 'ISO 22002 programas de prerrequisitos', fr: 'ISO 22002 programmes prérequis', de: 'ISO 22002 Präventivprogramme' }, aliases: ['iso 22002', 'prp', 'prps', '22002'], paths: { en: '/iso-22002-soft-serve' } },
  { labels: { en: 'Codex CXC 1-1969', es: 'Codex CXC 1-1969', fr: 'Codex CXC 1-1969', de: 'Codex CXC 1-1969' }, aliases: ['codex', 'cxc', 'food hygiene'], paths: { en: '/codex-food-hygiene-soft-serve' } },
  { labels: { en: 'NSF/ANSI 6 dispensing freezers', es: 'NSF/ANSI 6 congeladores dispensadores', fr: 'NSF/ANSI 6 congélateurs distributeurs', de: 'NSF/ANSI 6 Spendergefriergeräte' }, aliases: ['nsf', 'ansi 6', 'dispensing freezer'], paths: { en: '/nsf-ansi-6-dispensing-freezers' } },
]

function matchCountries(query, lang) {
  const code = ['en', 'es', 'fr', 'de'].includes(lang) ? lang : 'en'
  const labelOf = (item) => item.labels[code] || item.labels.en
  const pathOf = (item) => item.paths[code] || item.paths.en
  const q = query.trim().toLowerCase()
  const scored = SEARCH_ITEMS.map((item) => {
    const targets = [labelOf(item), ...Object.values(item.labels), ...item.aliases]
    const best = Math.min(...targets.map((t) => {
      const tl = (t || '').toLowerCase()
      if (tl.includes(q)) return 0
      return levenshtein(q, tl.slice(0, Math.max(q.length, 4)))
    }))
    return { label: labelOf(item), path: pathOf(item), score: best }
  })
  if (!q) return scored.map(({ label, path }) => ({ label, path }))
  return scored.filter((c) => c.score <= 2).sort((a, b) => a.score - b.score).map(({ label, path }) => ({ label, path }))
}


const FOUNDING_CHECKOUT = 'https://buy.stripe.com/6oUcN7fae39W6DHeNI7bW01'
const MONTHLY_CHECKOUT = 'https://buy.stripe.com/eVq9AVd267qcd25cFA7bW02'
const FREE_CERT_LIMIT = 5

// Set by the Stripe webhook (api/stripe-webhook.js).
const isPaidUser = (user) => user?.app_metadata?.paid === true || user?.app_metadata?.paid === 'true'

function Logo() {
  return (
    <img src="/logo.svg" alt="" width="32" height="32" />
  )
}

// QR codes are drawn here, for free, with no outside image service.
// A saved certificate's PNG is also kept in our own storage.
function qrFileName(number, code) {
  return `${number}-${code}.png`
}

function qrPublicUrl(number, code) {
  const base = import.meta.env.VITE_SUPABASE_URL
  if (!base || !number || !code) return ''
  return `${base.replace(/\/$/, '')}/storage/v1/object/public/certificate-qr/${encodeURIComponent(qrFileName(number, code))}`
}

function QrCode({ url, alt, stored }) {
  const [src, setSrc] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    setFailed(false)
    setSrc('')
    const draw = () => {
      QRCode.toDataURL(url, { margin: 1, width: 256, errorCorrectionLevel: 'M' })
        .then((data) => { if (live) setSrc(data) })
        .catch(() => { if (live) setFailed(true) })
    }
    if (stored) {
      const img = new Image()
      img.onload = () => { if (live) setSrc(stored) }
      img.onerror = () => { if (live) draw() }
      img.src = stored
    } else {
      draw()
    }
    return () => { live = false }
  }, [url, stored])
  if (failed) return <div className="cert-qr cert-qr-empty cert-qr-text">{url}</div>
  if (!src) return <div className="cert-qr cert-qr-empty" role="img" aria-label={alt} />
  return <img className="cert-qr" src={src} alt={alt} width="96" height="96" />
}

function formatDate(isoDate, lang) {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-')
  if (lang === 'de') return `${d}.${m}.${y}`
  if (lang === 'en') return `${m}/${d}/${y}`
  return `${d}/${m}/${y}`
}


// Inline SVG flags: emoji flags show as plain letters on Windows.
const FLAGS = {
  en: (
    <svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 19 10" aria-hidden="true">
      <rect width="19" height="10" fill="#b22234" />
      {[1, 3, 5, 7, 9].map((y) => <rect key={y} y={(y * 10) / 13} width="19" height={10 / 13} fill="#fff" />)}
      <rect y={(11 * 10) / 13} width="19" height={10 / 13} fill="#fff" />
      <rect width="7.6" height={(7 * 10) / 13} fill="#3c3b6e" />
    </svg>
  ),
  es: (
    <svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 3 2" aria-hidden="true">
      <rect width="3" height="2" fill="#aa151b" />
      <rect y="0.5" width="3" height="1" fill="#f1bf00" />
    </svg>
  ),
  fr: (
    <svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 3 2" aria-hidden="true">
      <rect width="1" height="2" fill="#002654" />
      <rect x="1" width="1" height="2" fill="#fff" />
      <rect x="2" width="1" height="2" fill="#ce1126" />
    </svg>
  ),
  de: (
    <svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 5 3" aria-hidden="true">
      <rect width="5" height="1" fill="#000" />
      <rect y="1" width="5" height="1" fill="#dd0000" />
      <rect y="2" width="5" height="1" fill="#ffce00" />
    </svg>
  ),
}

// Signature pad: pointer events cover mouse, pen and touch.
function SignaturePad({ value, onChange, t }) {
  const canvasRef = useRef(null)
  const drawing = useRef(false)
  const last = useRef(null)

  const setup = () => {
    const canvas = canvasRef.current
    const ratio = window.devicePixelRatio || 1
    const { width, height } = canvas.getBoundingClientRect()
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    const ctx = canvas.getContext('2d')
    ctx.scale(ratio, ratio)
    ctx.lineWidth = 2.2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#1a2024'
    if (value) {
      const img = new Image()
      img.onload = () => ctx.drawImage(img, 0, 0, width, height)
      img.src = value
    }
  }

  useEffect(() => {
    setup()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const point = (e) => {
    const r = canvasRef.current.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const start = (e) => {
    e.preventDefault()
    canvasRef.current.setPointerCapture(e.pointerId)
    drawing.current = true
    last.current = point(e)
    const ctx = canvasRef.current.getContext('2d')
    ctx.beginPath()
    ctx.arc(last.current.x, last.current.y, 1.1, 0, Math.PI * 2)
    ctx.fillStyle = '#1a2024'
    ctx.fill()
  }

  const move = (e) => {
    if (!drawing.current) return
    const p = point(e)
    const ctx = canvasRef.current.getContext('2d')
    ctx.beginPath()
    ctx.moveTo(last.current.x, last.current.y)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    last.current = p
  }

  const end = () => {
    if (!drawing.current) return
    drawing.current = false
    onChange(canvasRef.current.toDataURL('image/png'))
  }

  const clear = () => {
    const canvas = canvasRef.current
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
    onChange('')
  }

  return (
    <div className="sig" data-field="signature">
      <canvas
        ref={canvasRef}
        className="sig-canvas"
        tabIndex={-1}
        aria-label={t.labelSignature}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerLeave={end}
      />
      <div className="sig-foot">
        <span className="help-text">{t.helpSignature}</span>
        <button type="button" className="btn btn-quiet btn-small sig-clear" onClick={clear} disabled={!value}>{t.btnClearSignature}</button>
      </div>
    </div>
  )
}

const DRAFT_KEY = 'ssc-draft'
const TEMPLATES = ['standard', 'detailed', 'photo', 'custom']

function templateFromUrl() {
  if (typeof window === 'undefined') return null
  const q = new URLSearchParams(window.location.search).get('template')
  return TEMPLATES.includes(q) ? q : null
}

function writeTemplateUrl(template) {
  const url = new URL(window.location.href)
  url.searchParams.set('template', template)
  if (!url.hash) url.hash = 'generator'
  const next = url.pathname + url.search + url.hash
  if (next !== window.location.pathname + window.location.search + window.location.hash) {
    window.history.replaceState({}, '', next)
  }
}

const SAMPLE = {
  template: 'detailed',
  operation: 'full',
  business: 'CleanSwirl Sanitation',
  client: 'Sweet Scoops',
  location: 'Main St 12',
  machine: 'Taylor C709 · SN 12345',
  usState: 'OH',
  machineType: 'heat',
  heatCycle: '2026-12-15',
  lockout: 'pass',
  heatLog: 'yes',
  intervalBasis: 'rule',
  steps: 'drained,brushed,inspected,sanitized,reassembled,brushTimer',
  result: 'ok',
  techId: 'TX-0193',
  date: '2026-12-15',
  nextdue: '2026-12-29',
  tech: 'Alex Rivera',
  initials: 'AR',
  sanitizer: 'Stera-Sheen',
  concentration: '100 ppm',
  contact: '1 min',
  temp: '4 °C',
  visual: 'ok',
  corrective: '',
  parts: 'O-rings',
  photo: '',
}

// Up to this width the header menu is behind the Menu button. Same width as in index.css.
const MENU_FOLDS = '(max-width: 1200px)'

// Password input with an eye button. The password is hidden again when it is sent.
function PasswordField({ id, t, hide, value, onChange, autoComplete }) {
  const [shown, setShown] = useState(false)
  useEffect(() => { if (hide) setShown(false) }, [hide])
  const label = shown ? t.hidePassword : t.showPassword
  return (
    <div className="password-field">
      <input
        id={id} type={shown ? 'text' : 'password'} autoComplete={autoComplete} autoCapitalize="none" autoCorrect="off" spellCheck={false}
        required minLength={8} value={value} onChange={(e) => onChange(e.target.value)}
      />
      {/* preventDefault on mouse down keeps the cursor in the input */}
      <button type="button" className="password-toggle" aria-label={label} title={label} aria-controls={id} onMouseDown={(e) => e.preventDefault()} onClick={() => setShown(!shown)}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {shown && <path d="M4 20 20 4" />}
        </svg>
      </button>
    </div>
  )
}

function SiteFooter({ lang }) {
  const f = FOOTER_TEXT[lang]
  const home = HOME[lang]
  const [copied, setCopied] = useState(false)
  const saveLang = (code) => () => { try { window.localStorage.setItem('ssc-lang', code) } catch { /* storage blocked */ } }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + (home === '/' ? '/' : home))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard blocked */ }
  }
  const hash = (id) => (home === '/' ? `/#${id}` : `${home}#${id}`)
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <a className="logo" href={home}><img src="/logo.svg" alt="" width="32" height="32" /><span>SoftServeCert</span></a>
          <p>{f.tagline}</p>
          <p className="footer-contact"><a href={`mailto:${CONTACT}`}>{f.contact}: {CONTACT}</a></p>
        </div>
        <nav className="footer-cols" aria-label={f.product}>
          <div>
            <h2 className="footer-h">{f.product}</h2>
            <ul>
              <li><a href={hash('generator')}>{f.generator}</a></li>
              <li><a href={hash('pricing')}>{f.pricing}</a></li>
              <li><a href={hash('faq')}>{f.faq}</a></li>
              <li><a href="/verify">{f.verify}</a></li>
            </ul>
          </div>
          <div>
            <h2 className="footer-h">{f.rules}</h2>
            <ul>
              {rulePagesFor(lang).map(([key, pageLang, path]) => (
                <li key={key}><a href={path} hrefLang={pageLang} onClick={pageLang === lang ? undefined : saveLang(pageLang)}>{f.rulesLinks[key]}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="footer-h">{f.guides}</h2>
            <ul>
              {guidePagesFor(lang).map(([key, path, pageLang]) => (
                <li key={key}><a href={path} hrefLang={pageLang}>{f.guideLinks[key]}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="footer-h">{f.language}</h2>
            <ul className="footer-langs" translate="no">
              {Object.keys(HOME).map((code) => (
                <li key={code}><a href={HOME[code]} hrefLang={code} lang={code} aria-current={code === lang ? 'page' : undefined} onClick={saveLang(code)}>{LANG_NAMES[code]}</a></li>
              ))}
            </ul>
          </div>
        </nav>
        <div className="footer-share">
          <h2 className="footer-h">{f.share}</h2>
          <ul>
            {shareLinks(lang).map(([name, href, key]) => (
              <li key={name}><a href={href} target={href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer nofollow"><ShareIcon name={key} /><span className="share-label">{name}</span></a></li>
            ))}
            <li><button type="button" onClick={copy} className={copied ? 'is-copied' : undefined} aria-live="polite"><ShareIcon name="copy" /><span className="share-label">{copied ? f.copied : f.copy}</span></button></li>
          </ul>
        </div>
        <p className="footer-legal"><span>© 2026 SoftServeCert</span> <span>{f.disclaimer}</span> <a href="/about">{f.about}</a> <a href="/contact">{f.contact}</a> <a href="/privacy">{f.privacy}</a> <a href="/terms">{f.terms}</a></p>
      </div>
    </footer>
  )
}

function ShareIcon({ name }) {
  const [color, inner] = SHARE_ICONS[name]
  return <svg className="share-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" style={{ color }} dangerouslySetInnerHTML={{ __html: inner }} />
}

function Certificate({ data, t, lang, certNum, code, verifyUrl, storedQr = '', id, className = '', compact = false, layout = [], onPick, active = '', missing = [] }) {
  const eu = lang !== 'en'
  const custom = data.template === 'custom'
  const opLabel = { clean: t.opClean, disinfect: t.opDisinfect, full: t.opFull }[data.operation] || ''
  const visualLabel = data.visual === 'ok' ? t.visOk : data.visual === 'fail' ? t.visFail : ''
  const blank = <span className="cert-blank">—</span>
  // While drafting, each line opens the field it comes from. Several fields can share a line.
  const lineClass = (names) => (names.includes(active) ? 'is-active' : undefined)
  const show = (v, names = [], label = '') => {
    if (!onPick || !names.length) return v || blank
    const gap = names.find((n) => missing.includes(n))
    return (
      <button type="button" className={`cert-line${gap ? ' is-missing' : ''}`} aria-label={`${label}: ${v || t.addLine}`} onClick={() => onPick(gap || names[0])}>
        {v || !gap ? v || blank : <span className="cert-add-print">—</span>}
        {gap && <span className="cert-add">{t.addLine}</span>}
      </button>
    )
  }
  const rule = !eu && data.usState ? ruleFor(data.usState, data.machineType) : null
  const yn = (v) => (v === 'yes' ? st.yes : v === 'no' ? st.no : '')
  // A required line is shown while it is blank, so it can be picked and filled in.
  const wanted = (rows) => rows.filter((r) => r && (r[1] || r[2].some((n) => missing.includes(n))))
  const stateRows = wanted([
    [isProvince(data.usState) ? st.certProvince : st.certState, stateName(data.usState), ['usState']],
    rule && [st.certType, data.machineType === 'heat' ? st.shortHeat : st.shortStandard, ['machineType']],
  ])
  const basisRows = wanted([
    rule && basisOptions(data.usState, data.machineType).length > 0 && [st.basisLabel, [st.basis[data.intervalBasis], data.intervalBasis && data.intervalBasis !== 'rule' && data.intervalRef].filter(Boolean).join(' · '), ['intervalBasis', 'intervalRef']],
  ])
  const checkRows = rule ? wanted([
    rule.extra.heatCycle && [st.labelHeatCycle, data.heatCycle === 'unknown' ? st.certHeatCycleUnknown : formatDate(data.heatCycle, lang), ['heatCycle']],
    rule.extra.lockout && [st.labelLockout, st.lockout[data.lockout], ['lockout']],
    rule.extra.heatLog && [st.labelHeatLog, yn(data.heatLog), ['heatLog']],
    rule.extra.labTest && [st.labelLabTest, formatDate(data.labTest, lang), ['labTest']],
    rule.extra.nsf && [st.labelNsf, yn(data.nsf), ['nsf']],
  ]) : []
  const lockoutFailed = Boolean(rule && rule.extra.lockout && data.lockout === 'fail')
  const deficient = !eu && (lockoutFailed || (!custom && data.result === 'deficient'))
  const inLayout = (key) => layout.some((f) => f.key === key)
  const usRows = [
    [t.certIssued, data.business, ['business']],
    [t.certClient, data.client, ['client']],
    [t.certLocation, data.location, ['location']],
    [t.certMachine, data.machine, ['machine']],
    ...stateRows,
    [t.certService, formatDate(data.date, lang), ['date'], true],
    [t.certNext, formatDate(data.nextdue, lang), ['nextdue'], true],
    ...basisRows,
    [t.certTech, [data.tech, data.initials].filter(Boolean).join(' · '), ['tech', 'initials']],
    ...(data.techId ? [[st.certTechId, data.techId, ['techId']]] : []),
    ...(data.phone ? [[st.certPhone, data.phone, ['phone']]] : []),
    ...(data.result ? [[st.certResult, data.result === 'deficient' ? st.resultDeficient.replace(' (see below)', '') : st.resultOk, ['result']]] : []),
  ]
  const euRows = [
    [t.colWhat, [data.machine, opLabel].filter(Boolean).join(' — '), ['machine', 'operation']],
    [t.colWhen, formatDate(data.date, lang), ['date'], true],
    [t.colHow, [data.sanitizer, data.concentration, data.contact, data.temp].filter(Boolean).join(' · '), ['sanitizer', 'concentration', 'contact', 'temp'], true],
    [t.colWho, [data.tech, data.initials].filter(Boolean).join(' · '), ['tech', 'initials']],
    [t.colCheck, visualLabel, ['visual']],
    ...(data.parts ? [[t.certParts, data.parts, ['parts']]] : []),
    ...(data.corrective ? [[t.labelCorrective, data.corrective, ['corrective']]] : []),
    ...(data.nextdue ? [[t.certNext, formatDate(data.nextdue, lang), ['nextdue'], true]] : []),
    ...(data.notes && !compact ? [[t.certNotes, data.notes, ['notes']]] : []),
  ]
  const stepSet = (data.steps || '').split(',')
  const doneSteps = stepsFor(data.machineType).filter(([k]) => stepSet.includes(k))
  if (otherStepLabel(data)) doneSteps.push(['other', otherStepLabel(data)])
  const usExtra = [
    ...checkRows,
    [t.certSanitizer, [data.sanitizer, data.concentration, data.contact].filter(Boolean).join(' · '), ['sanitizer', 'concentration', 'contact']],
    [t.certTemp, data.temp, ['temp']],
    [t.certParts, data.parts, ['parts']],
    [st.labelDeficiency, deficient ? data.corrective : '', ['corrective']],
    [t.certPhoto, data.photo, ['photo']],
    [t.certNotes, data.notes, ['notes']],
  ].filter(([, v, names]) => (v || names.some((n) => missing.includes(n))) && !compact)

  const ruleLines = rule && (
    <>
      {rule.days === 1 && <p className="cert-rule">{st.certStaffDaily}</p>}
      <p className="cert-rule"><strong>{st.certRule}:</strong> {rule.cite}</p>
    </>
  )
  const basisLine = eu ? t.certBasis : data.usState === 'ZZ' ? st.certBasisOther : rule && rule.country === 'CA' ? st.certBasisCa : t.certBasis

  return (
    <article className={`certificate ${className}`} id={id} aria-label={t.certTitle}>
      <header className="cert-head">
        <div className="cert-brand">
          <img src="/logo.svg" alt="" width="28" height="28" />
          <span>{data.business || 'SoftServeCert'}</span>
        </div>
        <div className="cert-number">
          <span className="cert-number-label">{{ en: 'No.', es: 'N.º', fr: 'N°', de: 'Nr.' }[lang]}</span> {certNum}
        </div>
      </header>
      <p className="cert-title">{t.certTitle}</p>
      {deficient && <p className="cert-flag">{st.certDeficient}</p>}
      <p className="cert-sub">{t.certSub}</p>

      {custom ? (
        <>
          <dl className="cert-fields">
            {[
              ['business', t.certIssued, data.business],
              ...customRows(data, layout, t, BUILDER_TEXT[lang], formatDate, lang).map(([k, label, v, isNum]) => [k, label, v, isNum]),
              ...(eu ? [] : [
                ...stateRows,
                ...(inLayout('nextdue') ? basisRows : []),
                ...checkRows,
                ...(lockoutFailed && !inLayout('corrective') ? [[st.labelDeficiency, data.corrective, ['corrective']]] : []),
              ].map(([label, v, names]) => [names[0], label, v])),
              ['date', t.certService, formatDate(data.date, lang), true],
              ['tech', t.certTech, data.tech],
              ...(onPick && !data.signature ? [['signature', t.labelSignature, '']] : []),
            ].map(([k, label, value, isNum]) => (
              <div key={k} className={lineClass([k])}>
                <dt>{label}</dt>
                <dd className={isNum ? 'num' : undefined}>{show(value, [k], label)}</dd>
              </div>
            ))}
          </dl>
          {ruleLines}
          <p className="cert-basis">{basisLine}</p>
        </>
      ) : eu ? (
        <>
          <dl className="record-meta">
            <div className={lineClass(['business'])}><dt>{t.certIssued}</dt><dd>{show(data.business, ['business'], t.certIssued)}</dd></div>
            <div className={lineClass(['client'])}><dt>{t.certClient}</dt><dd>{show(data.client, ['client'], t.certClient)}</dd></div>
            <div className={lineClass(['location'])}><dt>{t.certLocation}</dt><dd>{show(data.location, ['location'], t.certLocation)}</dd></div>
          </dl>
          <table className="record-table">
            <tbody>
              {euRows.map(([label, value, names, isNum]) => (
                <tr key={label} className={lineClass(names)}><th scope="row">{label}</th><td className={isNum ? 'num' : undefined}>{show(value, names, label)}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="cert-basis">{t.certBasis}</p>
        </>
      ) : (
        <>
          <dl className="cert-fields">
            {usRows.map(([label, value, names, isNum]) => (
              <div key={label} className={lineClass(names)}>
                <dt>{label}</dt>
                <dd className={isNum ? 'num' : undefined}>{show(value, names, label)}</dd>
              </div>
            ))}
          </dl>
          {usExtra.length > 0 && (
            <dl className="cert-fields cert-fields-extra">
              {usExtra.map(([label, value, names]) => (
                <div key={label} className={lineClass(names)}><dt>{label}</dt><dd>{show(value, names, label)}</dd></div>
              ))}
            </dl>
          )}
          {!compact && doneSteps.length > 0 && (
            <div className={`cert-work${active === 'steps' || active === 'stepsOther' ? ' is-active' : ''}`}>
              <p className="cert-work-title">{st.certWork}</p>
              <ul>{doneSteps.map(([k, label]) => <li key={k}>{label}</li>)}</ul>
            </div>
          )}
          {ruleLines}
          <p className="cert-basis">{basisLine}</p>
        </>
      )}

      {data.signature && (
        <div className="cert-signature">
          <img src={data.signature} alt={t.certSignatureAlt} />
          <span>{t.certSignature} {data.tech}</span>
        </div>
      )}

      <footer className="cert-foot">
        {verifyUrl ? (
          <QrCode url={verifyUrl} stored={storedQr} alt={t.altQr} />
        ) : (
          <div className="cert-qr cert-qr-empty">{t.qrDraft}</div>
        )}
        <div className="cert-verify">
          <p className="cert-verify-title">{verifyUrl ? t.qrText : t.draftTitle}</p>
          <p className="cert-verify-sub">{verifyUrl ? t.qrSub : t.draftSub}</p>
          {code && <p className="cert-code">{t.certCode} <strong className="num">{code}</strong></p>}
        </div>
      </footer>
    </article>
  )
}

export default function App({ initialLang } = {}) {
  const [form, setForm] = useState({
    template: 'standard',
    operation: 'clean',
    business: '',
    client: '',
    location: '',
    machine: '',
    usState: '',
    machineType: 'heat',
    steps: '',
    stepsOther: '',
    result: '',
    techId: '',
    phone: '',
    heatCycle: '',
    lockout: '',
    heatLog: '',
    labTest: '',
    nsf: '',
    date: '',
    nextdue: '',
    intervalBasis: '',
    intervalRef: '',
    tech: '',
    notes: '',
    sanitizer: '',
    concentration: '',
    contact: '',
    temp: '',
    visual: '',
    corrective: '',
    initials: '',
    parts: '',
    photo: '',
    signature: '',
  })

  const [saved, setSaved] = useState(null) // { number, code } once stored
  const [visitFrom, setVisitFrom] = useState('') // machine a new visit was started from
  const [recordsKey, setRecordsKey] = useState(0)
  // Today's date, and the next due date from the state rule.
  const withToday = (f) => {
    const date = todayIso()
    const r = ruleFor(f.usState, f.machineType)
    return { ...f, date, nextdue: r && r.days > 1 ? addDays(date, r.days) : f.nextdue }
  }
  // Fields of the "Build from scratch" form, kept in this browser.
  const [layout, setLayoutState] = useState(DEFAULT_LAYOUT)
  useEffect(() => { setLayoutState(loadLayout()) }, [])
  const setLayout = (next) => { if (saved) setSaved(null); setLayoutState(next) }
  // Keep the draft in this browser: the sign-in email link opens a fresh page,
  // and the technician should find the certificate they were filling in.
  const [draftRestored, setDraftRestored] = useState(false)
  const [sigKey, setSigKey] = useState(0)
  const draftReady = useRef(false)
  const emptyForm = useRef(null)
  useEffect(() => {
    try {
      const d = JSON.parse(window.localStorage.getItem(DRAFT_KEY))
      if (d && typeof d === 'object') {
        setForm((f) => {
          const keep = Object.fromEntries(Object.entries(d).filter(([k, v]) => k in f && typeof v === 'string'))
          // Today's date and the due date it brings are filled in for everyone, so they alone aren't a draft.
          const anything = Object.entries(keep).some(([k, v]) => v && v !== f[k] && k !== 'nextdue' && !(k === 'date' && v === todayIso()))
          if (anything) { setDraftRestored(true); setSigKey((k) => k + 1) }
          // Drafts from before the basis and the three lockout answers were asked for.
          if (['yes', 'no'].includes(keep.lockout)) keep.lockout = ''
          if (!keep.intervalBasis) keep.intervalBasis = defaultBasis(keep.usState, keep.machineType)
          return { ...f, ...keep }
        })
      }
    } catch { /* no draft or storage blocked */ }
    const picked = templateFromUrl()
    if (picked) {
      setForm((f) => ({ ...f, template: picked }))
      setTimeout(() => document.getElementById('generator')?.scrollIntoView({ behavior: 'smooth' }), 0)
    }
    // At the machine the visit is today: start with today's date.
    setForm((f) => (f.date ? f : withToday(f)))
    draftReady.current = true
  }, [])
  useEffect(() => {
    if (!emptyForm.current) emptyForm.current = form
    if (!draftReady.current) return
    try { window.localStorage.setItem(DRAFT_KEY, JSON.stringify(form)) } catch { /* storage blocked: draft lasts for this page only */ }
  }, [form])
  const clearForm = () => {
    setForm(withToday(emptyForm.current))
    setVisitFrom('')
    nextdueTouched.current = false
    setSaved(null)
    setDraftRestored(false)
    setSigKey((k) => k + 1)
    try { window.localStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ }
  }
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [saveState, setSaveState] = useState('idle') // idle | sending | sent | saving | error
  const [pane, setPane] = useState('form')
  const [menuOpen, setMenuOpen] = useState(false)
  const [signInOpen, setSignInOpen] = useState(false)

  // Lock body scroll and mark menu open (mobile)
  useEffect(() => {
    const mobile = window.matchMedia(MENU_FOLDS).matches
    if (menuOpen && mobile) {
      document.body.classList.add('menu-open')
    } else {
      document.body.classList.remove('menu-open')
    }
    return () => document.body.classList.remove('menu-open')
  }, [menuOpen])
  const [authMode, setAuthMode] = useState('signin')
  const [sentKind, setSentKind] = useState('signin')
  const [panel, setPanel] = useState(null)
  const accountRef = useRef(null)

  const closeSignIn = () => {
    setSignInOpen(false)
    setSaveState((s) => (s === 'sent' || s === 'expired' ? 'idle' : s))
  }

  const openAuth = (mode) => {
    if (signInOpen && authMode === mode) {
      closeSignIn()
      return
    }
    setAuthMode(mode)
    setSaveState('idle')
    setSignInOpen(true)
    if (window.matchMedia(MENU_FOLDS).matches) setMenuOpen(true)
  }

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'SIGNED_IN' && (window.__sscFromEmail || sessionStorage.getItem('ssc.oauth'))) {
        window.__sscFromEmail = false
        try { sessionStorage.removeItem('ssc.oauth') } catch { /* the session is what matters */ }
        setPanel('records')
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
      }
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    const hash = window.location.hash
    if (hash !== '#account' && hash !== '#records') return
    setPanel(hash === '#account' ? 'account' : 'records')
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  }, [session])

  // The stored session can be older than a payment or cancellation, so the account panel asks the server.
  const [freshPaid, setFreshPaid] = useState(null)
  useEffect(() => {
    setFreshPaid(null)
    if (panel !== 'account') return
    let open = true
    supabase.auth.getUser().then(({ data }) => { if (open && data?.user) setFreshPaid(isPaidUser(data.user)) }, () => {})
    return () => { open = false }
  }, [panel])

  useEffect(() => {
    if (!panel) return
    const onKey = (e) => { if (e.key === 'Escape') setPanel(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [panel])

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    if (hash.get('error_code') !== 'otp_expired' && hash.get('error') !== 'access_denied') return
    setSignInOpen(true)
    setSaveState('expired')
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  }, [])

  useEffect(() => {
    if (!signInOpen) return
    const onPointer = (e) => {
      if (!accountRef.current?.contains(e.target)) closeSignIn()
    }
    const onKey = (e) => { if (e.key === 'Escape') closeSignIn() }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [signInOpen])

  const handleAuth = async (e) => {
    e.preventDefault()
    if (!email.trim() || password.length < 8) {
      setSaveState('error')
      return
    }
    setSaveState('sending')
    const redirectTo = `${window.location.origin}${window.location.pathname}${window.location.search}`
    if (authMode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: redirectTo },
      })
      if (error) {
        setSaveState('error')
        return
      }
      // If email confirmation is required, Supabase returns a user with no session.
      if (data.session) {
        setPassword('')
        closeSignIn()
      } else {
        setSentKind('signup')
        setSaveState('sent')
      }
      return
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) {
      const missing = /invalid login credentials/i.test(error.message || '')
      setSaveState(missing ? 'no-account' : 'error')
      return
    }
    setPassword('')
    closeSignIn()
  }

  const signInGoogle = async () => {
    setSaveState('sending')
    try { sessionStorage.setItem('ssc.oauth', '1') } catch { /* still try the redirect */ }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${window.location.pathname}${window.location.search}` },
    })
    if (error) {
      try { sessionStorage.removeItem('ssc.oauth') } catch { /* nothing stored */ }
      setSaveState('error')
    }
  }

  const saveCertificate = async () => {
    // An issued certificate can't be changed, so every required line must be filled in first.
    if (missing.length) {
      setSaveState('incomplete')
      editField(missing[0], { explain: true })
      return
    }
    setSaveState('saving')
    // First 5 certificates are free. After that a paid plan is required.
    const { count, error: countError } = await supabase
      .from('certificates')
      .select('id', { count: 'exact', head: true })
    if (countError) { setSaveState('error'); return }
    if ((count || 0) >= FREE_CERT_LIMIT && !isPaidUser(session?.user)) {
      // The stored session can be older than the payment, so ask the server before blocking.
      const { data: fresh } = await supabase.auth.getUser()
      if (!isPaidUser(fresh?.user)) {
        setSaveState('limit')
        return
      }
    }
    const { template, ...rest } = form
    // Drop state fields that the chosen state and machine type don't use.
    const r = ruleFor(form.usState, form.machineType)
    const stateKeys = ['heatCycle', 'lockout', 'heatLog', 'labTest', 'nsf']
    const basis = !eu && intervalOptions.length > 0 && form.intervalBasis
    const unused = (k) => (stateKeys.includes(k) && !(r && r.extra[k]))
      || (k === 'intervalBasis' && !basis)
      || (k === 'intervalRef' && (!basis || basis === 'rule'))
    const fields = template === 'custom'
      ? {
          template,
          business: form.business,
          date: form.date,
          tech: form.tech,
          ...(form.signature ? { signature: form.signature } : {}),
          ...(eu ? {} : Object.fromEntries(['usState', ...(r ? ['machineType'] : []), ...stateKeys, 'intervalBasis', 'intervalRef']
            .filter((k) => form[k] && !unused(k)).map((k) => [k, form[k]]))),
          ...(lockoutFailed ? { result: 'deficient', ...(layout.some((f) => f.key === 'corrective') ? {} : { corrective: form.corrective }) } : {}),
          // Label and value in the technician's order, so the verify page can show fields it doesn't know.
          custom: customRows(form, layout, t, BUILDER_TEXT[lang], formatDate, lang).filter(([, , v]) => v).map(([, label, v]) => [label, v]),
        }
      : Object.fromEntries(Object.entries({ template, ...rest }).filter(([k, v]) => v && (k !== 'machineType' || r) && !unused(k) && (k !== 'stepsOther' || form.steps.split(',').includes('other'))))
    const { data, error } = await supabase
      .from('certificates')
      .insert({ lang, fields })
      .select('number, code')
      .single()
    if (error) { setSaveState('error'); return }
    const verifyUrl = `${window.location.origin}/verify?id=${encodeURIComponent(data.number)}&code=${encodeURIComponent(data.code)}`
    try {
      const dataUrl = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 256, errorCorrectionLevel: 'M' })
      const bin = atob(dataUrl.split(',')[1])
      const bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
      const { error: uploadError } = await supabase.storage.from('certificate-qr').upload(qrFileName(data.number, data.code), new Blob([bytes], { type: 'image/png' }), {
        contentType: 'image/png',
        cacheControl: '31536000',
        upsert: false,
      })
      if (uploadError) throw uploadError
    } catch {
      // The certificate is already saved. The page still draws the code if storage is unavailable.
    }
    // Issued: the draft is done, so a reload doesn't offer it again as unsaved.
    try { window.localStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ }
    setDraftRestored(false)
    setVisitFrom('')
    setSaved(data)
    setSaveState('idle')
    setRecordsKey((k) => k + 1)
  }

  // A new visit from a past record: same client, machine and technician, today's date.
  // keepMachine false = the next machine at the same client.
  const startVisit = (prev, { keepMachine = true } = {}) => {
    const carry = ['template', 'operation', 'business', 'client', 'location', 'machine', 'usState', 'machineType', 'tech', 'techId', 'phone', 'sanitizer', 'concentration', 'contact']
    const next = { ...emptyForm.current }
    for (const k of carry) if (typeof prev[k] === 'string' && prev[k]) next[k] = prev[k]
    if (next.template === 'custom') next.template = 'standard'
    if (!keepMachine) next.machine = ''
    const date = todayIso()
    next.date = date
    const r = ruleFor(next.usState, next.machineType)
    if (r) next.nextdue = r.days > 1 ? addDays(date, r.days) : ''
    else if (prev.date && prev.nextdue) {
      // No state rule (EU records): keep the interval the technician used last time.
      const gap = daysBetween(prev.date, prev.nextdue)
      next.nextdue = gap > 0 ? addDays(date, gap) : ''
    }
    next.intervalBasis = defaultBasis(next.usState, next.machineType)
    if (keepMachine && basisOptions(next.usState, next.machineType).includes(prev.intervalBasis)) {
      // Same machine: what its interval rests on, and the interval itself, still hold.
      next.intervalBasis = prev.intervalBasis
      next.intervalRef = prev.intervalRef || ''
      const gap = prev.date && prev.nextdue ? daysBetween(prev.date, prev.nextdue) : 0
      if (gap > 0 && prev.intervalBasis !== 'rule') next.nextdue = addDays(date, gap)
    }
    nextdueTouched.current = false
    setForm(next)
    setSaved(null)
    setSaveState('idle')
    setDraftRestored(false)
    setVisitFrom(keepMachine ? next.machine : '')
    setSigKey((k) => k + 1)
    setPane('form')
    setTimeout(() => {
      document.getElementById('generator')?.scrollIntoView({ behavior: 'smooth' })
      if (!keepMachine) document.getElementById('machine')?.focus({ preventScroll: true })
    }, 0)
  }

  const openSignIn = () => openAuth('signin')

  const startNew = () => {
    setSaved(null)
    setSaveState('idle')
  }

  // The next-due date follows the state rule until the technician edits it by hand.
  const nextdueTouched = useRef(false)
  const handleChange = (e) => {
    if (saved) setSaved(null)
    const { name, value } = e.target
    if (name === 'nextdue') nextdueTouched.current = Boolean(value)
    if (name === 'template' && TEMPLATES.includes(value)) writeTemplateUrl(value)
    setForm((f) => {
      const next = { ...f, [name]: value }
      if (['date', 'usState', 'machineType'].includes(name) && !nextdueTouched.current) {
        const r = ruleFor(next.usState, next.machineType)
        if (r && next.date) next.nextdue = r.days > 1 ? addDays(next.date, r.days) : ''
      }
      if (['usState', 'machineType'].includes(name) && value !== f[name]) {
        next.intervalBasis = defaultBasis(next.usState, next.machineType, f.intervalBasis)
        if (next.intervalBasis !== 'manual') next.intervalRef = ''
      }
      if (name === 'intervalBasis') next.intervalRef = ''
      if (basisOptions(next.usState, next.machineType).length && next.date && next.nextdue) {
        const days = daysBetween(next.date, next.nextdue)
        if (!next.intervalBasis) next.intervalBasis = defaultBasis(next.usState, next.machineType)
        if (!basisFits(next.usState, next.machineType, next.intervalBasis, days)) next.intervalBasis = ''
      }
      // A failed lockout is a problem found, whatever was picked as the result.
      if (next.lockout === 'fail' && ruleFor(next.usState, next.machineType)?.extra.lockout) next.result = 'deficient'
      return next
    })
  }
  const formRule = ruleFor(form.usState, form.machineType)

  const custom = form.template === 'custom'

  // Empty during pre-rendering and hydration, so the static HTML matches; filled in right after.
  const [origin, setOrigin] = useState('')
  useEffect(() => { setOrigin(window.location.origin) }, [])
  const verifyLink = (num, code) => `${origin}/verify?id=${encodeURIComponent(num)}${code ? `&code=${encodeURIComponent(code)}` : ''}`
  const certNum = saved ? saved.number : null

  const pathLang = () => {
    if (typeof window === 'undefined') return null
    const seg = window.location.pathname.split('/').filter(Boolean)[0]
    return ['en', 'es', 'fr', 'de'].includes(seg) ? seg : null
  }

  const browserLang = () => {
    if (typeof navigator === 'undefined') return 'en'
    const code = (navigator.language || 'en').toLowerCase().split('-')[0]
    return ['es', 'fr', 'de'].includes(code) ? code : 'en'
  }

  // A language the visitor picked wins over browser detection, so EN sticks
  // for someone whose browser is set to German, Spanish or French.
  const storedLang = () => {
    try {
      const code = window.localStorage.getItem('ssc-lang')
      return ['en', 'es', 'fr', 'de'].includes(code) ? code : null
    } catch {
      return null
    }
  }

  const resolveLang = () => pathLang() || storedLang() || browserLang()

  // initialLang is set only when pre-rendering a language page at build time
  const [lang, setLang] = useState(() => initialLang || resolveLang())
  const t = translations[lang]
  const b = BUILDER_TEXT[lang]
  const eu = lang !== 'en'

  const lockoutFailed = !eu && Boolean(formRule?.extra.lockout) && form.lockout === 'fail'
  // A custom form asks what the next-due date rests on only if it has that date.
  const intervalOptions = eu || (custom && !layout.some((f) => f.key === 'nextdue')) ? [] : basisOptions(form.usState, form.machineType)
  const interval = form.date && form.nextdue ? daysBetween(form.date, form.nextdue) : 0
  const limit = intervalOptions.length ? intervalLimit(form.usState, form.machineType, form.intervalBasis) : null
  const pastLimit = limit && interval > limit ? st.pastLimit(interval, limit, intervalOptions.includes('rule') ? formRule.cite : '') : ''
  // Only states that ask for a lockout also ask for a cycle every 24 hours.
  const heatCycleOld = Boolean(formRule?.extra.lockout) && /^\d/.test(form.heatCycle) && form.date && daysBetween(form.heatCycle, form.date) > 1

  // Heat-treatment lines the chosen state asks for, plus what a failed lockout needs.
  const stateRequired = eu ? [] : [
    ...['heatCycle', 'lockout', 'heatLog'].filter((k) => formRule?.extra[k]),
    ...(intervalOptions.length ? ['intervalBasis'] : []),
    ...(lockoutFailed ? ['corrective'] : []),
  ]
  // Required fields that are still blank. The certificate marks their lines.
  const required = custom
    ? [...stateRequired, 'business', 'date', 'tech', 'signature']
    : eu
      ? ['client', 'location', 'machine', 'date', 'sanitizer', 'concentration', 'contact', 'temp', 'visual', 'business', 'tech']
      : ['client', 'location', 'machine', 'usState', ...stateRequired, 'date', 'nextdue', 'business', 'tech']
  const missing = required.filter((k) => !form[k].trim())
  const [activeField, setActiveField] = useState('')
  // A line on the certificate was chosen: go to its field (on phones, back to the form pane).
  // explain: also show the browser's own "fill in this field" message.
  const editField = (name, { explain = false } = {}) => {
    setPane('form')
    setTimeout(() => {
      const root = document.getElementById('pane-form')
      const el = root.querySelector(`[name="${name}"], [data-field="${name}"]`)
      if (!el) return
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
      const target = el.matches('input, select, textarea') ? el : el.querySelector('input, canvas')
      target?.focus({ preventScroll: true })
      // After the scroll: some browsers close the message when the page moves.
      if (explain && !target?.value) setTimeout(() => target?.reportValidity?.(), calm ? 0 : 600)
    }, 0)
  }

  useEffect(() => {
    const fromPath = pathLang()
    if (fromPath) {
      // The pre-rendered HTML can be in another language than the URL (e.g. a server without the /de rewrite)
      if (fromPath !== lang) setLang(fromPath)
      return
    }
    const detected = storedLang() || browserLang()
    if (detected !== 'en') {
      window.history.replaceState({}, '', `/${detected}${window.location.search}${window.location.hash}`)
      setLang(detected)
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : lang
    document.title = t.metaTitle || t.heroTitle
    const metaDesc = document.querySelector('meta[name="description"]')
    if (metaDesc && t.metaDescription) metaDesc.setAttribute('content', t.metaDescription)
    const ogTitle = document.querySelector('meta[property="og:title"]')
    if (ogTitle) ogTitle.setAttribute('content', t.metaTitle || t.heroTitle)
    const ogDesc = document.querySelector('meta[property="og:description"]')
    if (ogDesc && t.metaDescription) ogDesc.setAttribute('content', t.metaDescription)
    const canonical = document.querySelector('link[rel="canonical"]')
    if (canonical) {
      const base = 'https://softservecert.com'
      canonical.setAttribute('href', lang === 'en' ? base + '/' : base + '/' + lang)
    }
  }, [lang, t])

  useEffect(() => {
    // A path without a language is the English page, whatever was picked before.
    const onPop = () => setLang(pathLang() || 'en')
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const changeLang = (code) => {
    setLang(code)
    try { window.localStorage.setItem('ssc-lang', code) } catch { /* storage blocked: choice lasts for this page only */ }
    const path = code === 'en' ? '/' : `/${code}`
    const params = new URLSearchParams(window.location.search)
    if (params.has('template')) params.set('template', form.template)
    const qs = params.toString()
    window.history.pushState({}, '', path + (qs ? `?${qs}` : '') + window.location.hash)
    document.documentElement.lang = code === 'en' ? 'en' : code
    // Picked on purpose: the browser must not translate it back (see scripts/no-translate.mjs).
    document.documentElement.setAttribute('translate', 'no')
  }


  const accountPaid = freshPaid ?? isPaidUser(session?.user)

  const checkoutUrl = (base) => {
    if (!session?.user?.id) return base
    const url = new URL(base)
    url.searchParams.set('client_reference_id', session.user.id)
    return url.toString()
  }

  const sample = { ...SAMPLE, notes: t.sampleNotes, parts: t.sampleParts || SAMPLE.parts }
  const sampleNum = 'SSC-DEMO-0042'
  const langs = [['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch']]

  const yesNo = (name, label, options = [['yes', st.yes], ['no', st.no]], required = false) => (
    <div className="field-group">
      <label htmlFor={name}>{label} {required && <span className="req">*</span>}</label>
      <select id={name} name={name} value={form[name]} onChange={handleChange} required={required}>
        <option value="">—</option>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </div>
  )
  // State, machine type and what that state asks for. Used by the standard and the custom form.
  const stateFields = (
    <>
      <div className="field-group">
        <StatePicker
          name="usState"
          value={form.usState}
          onChange={(v) => handleChange({ target: { name: 'usState', value: v } })}
          label={custom ? <>{st.labelState} <span className="optional">{t.optional}</span></> : <>{st.labelState} <span className="req">*</span></>}
          listLabel={st.labelState}
          placeholder={st.typeState}
          help={st.helpState}
          emptyText={st.noMatch}
          required={!custom}
        />
      </div>
      {(!custom || formRule) && (
        <div className="field-group">
          <label htmlFor="machineType">{st.labelMachineType}</label>
          <select id="machineType" name="machineType" value={form.machineType} onChange={handleChange}>
            <option value="heat">{st.typeHeat}</option>
            <option value="standard">{st.typeStandard}</option>
          </select>
          <p className="help-text">{st.helpMachineType}</p>
        </div>
      )}
      {formRule && (
        <>
          <div className={`rule-box${formRule.verified ? ' is-verified' : ''}`} role="status">
            <p className="rule-tag">{formRule.country === 'CA' ? (formRule.verified ? st.ruleVerifiedCa : st.ruleDefaultCa) : (formRule.verified ? st.ruleVerified : formRule.checked ? st.ruleChecked : st.ruleDefault)} · {formRule.days === 1 ? st.intervalDaily : formRule.days ? st.intervalDays(formRule.days) : st.intervalManual}</p>
            <p>{formRule.text}</p>
            {formRule.days === 1 && <p>{st.staffDaily}</p>}
            {formRule.note && <p className="rule-note">{formRule.note}</p>}
            <p className="rule-src">{st.source}: <a href={formRule.url} target="_blank" rel="noopener noreferrer">{formRule.cite}</a></p>
          </div>
          {formRule.extra.heatCycle && (
            <div className="field-group">
              <label htmlFor="heatCycle">{st.labelHeatCycle} <span className="req">*</span></label>
              <input type="date" id="heatCycle" name="heatCycle" value={form.heatCycle === 'unknown' ? '' : form.heatCycle} onChange={handleChange} disabled={form.heatCycle === 'unknown'} required />
              <p className="help-text">{st.helpHeatCycle}</p>
              <label className="check">
                <input type="checkbox" checked={form.heatCycle === 'unknown'} onChange={(e) => handleChange({ target: { name: 'heatCycle', value: e.target.checked ? 'unknown' : '' } })} />
                <span>{st.heatCycleUnknown}</span>
              </label>
              {heatCycleOld && <p className="field-warning" role="status">{st.heatCycleOld}</p>}
            </div>
          )}
          {formRule.extra.lockout && yesNo('lockout', st.labelLockout, ['pass', 'fail', 'untested'].map((v) => [v, st.lockout[v]]), true)}
          {lockoutFailed && <p className="field-warning" role="status">{st.lockoutFailed}</p>}
          {lockoutFailed && custom && !layout.some((f) => f.key === 'corrective') && (
            <div className="field-group">
              <label htmlFor="correctiveCustom">{st.labelDeficiency} <span className="req">*</span></label>
              <input type="text" id="correctiveCustom" name="corrective" value={form.corrective} onChange={handleChange} placeholder={st.phDeficiency} required />
            </div>
          )}
          {formRule.extra.heatLog && yesNo('heatLog', st.labelHeatLog, undefined, true)}
          {formRule.extra.nsf && yesNo('nsf', st.labelNsf)}
          {formRule.extra.labTest && (
            <div className="field-group">
              <label htmlFor="labTest">{st.labelLabTest}</label>
              <input type="date" id="labTest" name="labTest" value={form.labTest} onChange={handleChange} />
            </div>
          )}
        </>
      )}
    </>
  )
  const basisFields = intervalOptions.length > 0 && (
    <>
      {pastLimit && <p className="field-warning" role="status">{pastLimit}</p>}
      <div className="field-group">
        <label htmlFor="intervalBasis">{st.basisLabel} <span className="req">*</span></label>
        <select id="intervalBasis" name="intervalBasis" value={form.intervalBasis} onChange={handleChange} required>
          <option value="">—</option>
          {intervalOptions.map((k) => <option key={k} value={k} disabled={!basisFits(form.usState, form.machineType, k, interval)}>{st.basis[k]}</option>)}
        </select>
        <p className="help-text">{st.helpBasis}</p>
      </div>
      {form.intervalBasis && form.intervalBasis !== 'rule' && (
        <div className="field-group">
          <label htmlFor="intervalRef">{st.labelBasisRef} <span className="optional">{t.optional}</span></label>
          <input type="text" id="intervalRef" name="intervalRef" value={form.intervalRef} onChange={handleChange} placeholder={st.phBasisRef} maxLength={120} />
        </div>
      )}
    </>
  )

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <a className="logo" href="#top">
            <Logo />
            <span>SoftServeCert</span>
          </a>
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="menu-icon" aria-hidden="true" />
            {t.menu}
          </button>
          <div className={`site-menu${menuOpen ? ' is-open' : ''}`} id="site-menu">
            <nav className="nav" aria-label="Main navigation">
              {session && (
                <>
                  <button type="button" className="nav-link" aria-expanded={panel === 'account'} onClick={() => { setPanel((p) => (p === 'account' ? null : 'account')); setMenuOpen(false) }}>{t.accountNav}</button>
                  <button type="button" className="btn btn-small" aria-expanded={panel === 'records'} onClick={() => { setPanel((p) => (p === 'records' ? null : 'records')); setMenuOpen(false) }}>{RECORDS_TEXT[lang].navRecords}</button>
                </>
              )}
              {[...(session ? [] : [['#how-it-works', t.navHow]]), ['#generator', t.navGen], ['#pricing', t.navPricing], ['#faq', t.navFaq]].map(([href, label]) => (
                <a key={href} className="nav-link" href={href} onClick={() => setMenuOpen(false)}>{label}</a>
              ))}
            </nav>
            <div className="lang-switch" translate="no" role="group" aria-label="Language">
              {langs.map(([code, name]) => (
                <button key={code} type="button" lang={code} onClick={() => { changeLang(code); setMenuOpen(false) }} aria-pressed={lang === code}>
                  <span className="flag">{FLAGS[code]}</span>{code.toUpperCase()}<span className="sr-only">, {name}</span>
                </button>
              ))}
            </div>
            {supabase && (
              <div className="account" ref={accountRef}>
                {session ? (
                  <span className="account-signed">
                    <button type="button" className="account-email link-btn" title={session.user.email} onClick={() => setPanel('account')}>{session.user.email}</button>
                    <button type="button" className="link-btn" onClick={() => supabase.auth.signOut()}>{t.signOut}</button>
                  </span>
                ) : (
                  <div className="account-actions">
                    <button type="button" className="btn btn-small" aria-expanded={signInOpen && authMode === 'signup'} aria-controls="signin-panel" onClick={() => openAuth('signup')}>
                      {t.btnSignUp}
                    </button>
                    <button type="button" className="btn btn-quiet btn-small" aria-expanded={signInOpen && authMode === 'signin'} aria-controls="signin-panel" onClick={() => openAuth('signin')}>
                      {t.btnSignIn}
                    </button>
                  </div>
                )}
                {!session && signInOpen && (
                  <div className="signin-panel" id="signin-panel">
                    {saveState === 'sent' ? (
                      <div className="signin-sent">
                        <div>
                          <p className="save-status">{sentKind === 'signup' ? t.linkSentSignUp : t.linkSent} {email}</p>
                          <p className="help-text">{t.linkWait}</p>
                        </div>
                        <button type="button" className="signin-close" aria-label={t.menuClose} onClick={closeSignIn}>×</button>
                      </div>
                    ) : saveState === 'expired' ? (
                      <div className="signin-sent">
                        <p className="save-error" role="alert">{t.linkExpired}</p>
                        <button type="button" className="signin-close" aria-label={t.menuClose} onClick={closeSignIn}>×</button>
                      </div>
                    ) : (
                      <form className="signin" onSubmit={handleAuth}>
                        <p className="signin-title">{authMode === 'signup' ? t.signUpTitle : t.signInTitle}</p>
                        <label htmlFor="signin-email">{t.signInLabel}</label>
                        <input id="signin-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
                        <label htmlFor="signin-password">{t.labelPassword}</label>
                        <PasswordField
                          key={authMode} id="signin-password" t={t} hide={saveState === 'sending'}
                          autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={setPassword}
                        />
                        <button type="submit" className="btn" disabled={saveState === 'sending'}>{authMode === 'signup' ? t.btnCreateAccount : t.btnSignIn}</button>
                        <p className="help-text">{authMode === 'signup' ? t.signUpHelp : t.signInHelp}</p>
                        <div className="auth-or"><span>{t.or}</span></div>
                        <button type="button" className="btn btn-quiet" onClick={signInGoogle} disabled={saveState === 'sending'}>{t.btnGoogle}</button>
                        <button type="button" className="link-btn" onClick={() => { setAuthMode(authMode === 'signup' ? 'signin' : 'signup'); setSaveState('idle') }}>
                          {authMode === 'signup' ? t.haveAccount : t.noAccountYet}
                        </button>
                        {saveState === 'no-account' && <p className="save-error" role="alert">{t.noAccount}</p>}
                        {saveState === 'error' && <p className="save-error" role="alert">{t.saveError}</p>}
                  {saveState === 'limit' && (
                    <p className="save-error" role="alert">
                      {t.freeLimitReached} <a href="#pricing">{t.seePricing}</a>
                    </p>
                  )}
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {supabase && session && panel && (
        <div className="modal-back" onMouseDown={() => setPanel(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={panel === 'account' ? 'account-heading' : 'records-heading'}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <button type="button" className="modal-close" aria-label={t.menuClose} onClick={() => setPanel(null)}>×</button>
            {panel === 'account' && (
              <div>
                <h2 id="account-heading">{t.accountTitle}</h2>
                <dl className="account-sheet">
                  <div><dt>{t.accountEmail}</dt><dd>{session.user.email}</dd></div>
                  <div><dt>{t.accountPlan}</dt><dd>{accountPaid ? t.planPaid : t.planFree}</dd></div>
                </dl>
                {accountPaid ? (
                  <PlanSection t={t} formatDate={(iso) => formatDate(iso, lang)} />
                ) : (
                  <>
                    <p className="help-text">{t.choosePlan}</p>
                    <p className="account-plans">
                      <a className="btn btn-small" href={checkoutUrl(FOUNDING_CHECKOUT)}>{t.chooseFounding}</a>
                      <a className="btn btn-quiet btn-small" href={checkoutUrl(MONTHLY_CHECKOUT)}>{t.chooseMonthly}</a>
                    </p>
                  </>
                )}
              </div>
            )}
            {panel === 'records' && (
              <Records
                session={session}
                lang={lang}
                t={t}
                refreshKey={recordsKey}
                onStartVisit={(f) => { setPanel(null); startVisit(f) }}
                onEmptyStart={() => { setPanel(null); document.getElementById('generator')?.scrollIntoView({ behavior: 'smooth' }) }}
              />
            )}
          </div>
        </div>
      )}

      <main id="top">
        <section className="hero" aria-labelledby="hero-heading">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow">{t.heroEyebrow}</p>
              <h1 id="hero-heading">{(t.heroTitleBreak || t.heroTitle).replace(/\S+/g, (w) => { const parts = w.split('-'); return parts.length < 3 ? parts.join('\u2011') : parts.slice(0, -1).join('\u2011') + '-' + parts[parts.length - 1] })}</h1>
              <p className="lead">{t.heroLead}</p>
              <div className="hero-actions">
                <a href="#generator" className="btn">{t.heroCtaGen}</a>
                <a href={verifyLink(sampleNum)} className="btn btn-quiet">{t.heroCtaSample}</a>
              </div>
              <p className="help-text free-note">{t.freeNote}</p>
            </div>
            <div className="hero-board" aria-hidden="true">
              <div className="clipboard">
                <div className="clip" />
                <div className="paper-wrap">
                  <Certificate data={sample} t={t} lang={lang} certNum={sampleNum} verifyUrl={verifyLink(sampleNum)} compact />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="why" aria-labelledby="why-heading">
          <div className="container narrow">
            <h2 id="why-heading">{t.whyTitle}</h2>
            <p className="subtitle">{t.whyLead}</p>
            <ul className="why-list">
              <li>{t.why1}</li>
              <li>{t.why2}</li>
              <li>{t.why3}</li>
            </ul>
            <div className="proof">
              <a className="proof-link" href={verifyLink(sampleNum)}>{t.proofSample} →</a>
            </div>
            <div className="rules-note">
              <h3 className="h3">{t.rulesTitle}</h3>
              <p>{t.rulesText}</p>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="band">
          <div className="container narrow">
            <h2>{t.howTitle}</h2>
            <p className="subtitle">{t.howSub}</p>
            <ol className="steps">
              <li><span><strong>{t.howStep1Title}</strong> {t.howStep1}</span></li>
              <li><span><strong>{t.howStep2Title}</strong> {t.howStep2}</span></li>
              <li><span><strong>{t.howStep3Title}</strong> {t.howStep3}</span></li>
            </ol>
            <h3 className="h3">{t.howFieldsTitle}</h3>
            <table className="fields-table">
              <thead>
                <tr><th scope="col">{t.colField}</th><th scope="col">{t.colPurpose}</th></tr>
              </thead>
              <tbody>
                <tr><td>{t.rowCert}</td><td>{t.rowCertP}</td></tr>
                <tr><td>{t.rowWho}</td><td>{t.rowWhoP}</td></tr>
                <tr><td>{t.rowAsset}</td><td>{t.rowAssetP}</td></tr>
                <tr><td>{t.rowDates}</td><td>{t.rowDatesP}</td></tr>
                <tr><td>{t.rowQr}</td><td>{t.rowQrP}</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="generator" className="generator">
          <div className="container">
            <h2>{t.genTitle}</h2>
            <p className="subtitle">{t.genSub}</p>

            <div className="pane-tabs" role="tablist" aria-label={t.genTitle}>
              <button type="button" role="tab" id="tab-form" aria-controls="pane-form" aria-selected={pane === 'form'} onClick={() => setPane('form')}>{t.tabForm}</button>
              <button type="button" role="tab" id="tab-preview" aria-controls="pane-preview" aria-selected={pane === 'preview'} onClick={() => setPane('preview')}>{t.tabPreview}</button>
            </div>

            <div className={`gen-grid show-${pane}`}>
              <div
                className="gen-form"
                id="pane-form"
                role="tabpanel"
                aria-labelledby="tab-form"
                onFocus={(e) => setActiveField(e.target.name || e.target.closest('[data-field]')?.dataset.field || '')}
                onBlur={() => setActiveField('')}
              >
                {visitFrom && !saved && (
                  <p className="draft-restored" role="status">{RECORDS_TEXT[lang].startedFrom(visitFrom)}</p>
                )}
                {draftRestored && (
                  <p className="draft-restored" role="status">
                    {t.draftRestored}{' '}
                    <button type="button" className="link-btn" onClick={clearForm}>{t.btnClearForm}</button>
                  </p>
                )}
                <form aria-label="Certificate generation form">
                  <div className="template-row">
                    <label htmlFor="template">{eu ? b.labelForm : t.labelTemplate}</label>
                    {eu ? (
                      <select id="template" name="template" value={custom ? 'custom' : 'standard'} onChange={handleChange}>
                        <option value="standard">{b.optEuRecord}</option>
                        <option value="custom">{b.optCustom}</option>
                      </select>
                    ) : (
                      <select id="template" name="template" value={form.template} onChange={handleChange}>
                        <option value="standard">{t.optStandard}</option>
                        <option value="detailed">{t.optDetailed}</option>
                        <option value="photo">{t.optPhoto}</option>
                        <option value="custom">{b.optCustom}</option>
                      </select>
                    )}
                  </div>

                  {custom ? (
                    <>
                      <Builder layout={layout} setLayout={setLayout} t={t} lang={lang} session={session} />
                      <fieldset className="form-section">
                        <legend>{b.legendFill}</legend>
                        {!eu && stateFields}
                        {!eu && basisFields}
                        <div className="field-group">
                          <label htmlFor="business">{t.labelBusiness} <span className="req">*</span></label>
                          <input type="text" id="business" name="business" value={form.business} onChange={handleChange} required />
                        </div>
                        {layout.map((f) => <FieldInput key={f.key} f={f} form={form} onChange={handleChange} t={t} b={b} />)}
                        <div className="field-group">
                          <label htmlFor="date">{t.labelDate} <span className="req">*</span></label>
                          <input type="date" id="date" name="date" value={form.date} onChange={handleChange} required />
                        </div>
                        <div className="field-group">
                          <label htmlFor="tech">{t.labelTech} <span className="req">*</span></label>
                          <input type="text" id="tech" name="tech" value={form.tech} onChange={handleChange} required />
                        </div>
                        <div className="field-group">
                          <span className="label">{t.labelSignature} <span className="req">*</span></span>
                          <SignaturePad key={sigKey} value={form.signature} onChange={(v) => { if (saved) setSaved(null); setForm((f) => ({ ...f, signature: v })) }} t={t} />
                          {saveState === 'incomplete' && !form.signature && <p className="save-error" role="alert">{t.signatureNeeded}</p>}
                        </div>
                      </fieldset>
                    </>
                  ) : (
                    <>
                  <fieldset className="form-section">
                    <legend>{t.legendClient}</legend>
                    <div className="field-pair">
                      <div className="field-group">
                        <label htmlFor="client">{t.labelClient} <span className="req">*</span></label>
                        <input type="text" id="client" name="client" value={form.client} onChange={handleChange} required />
                        <p className="help-text">{t.helpClient}</p>
                      </div>
                      <div className="field-group">
                        <label htmlFor="location">{t.labelLocation} <span className="req">*</span></label>
                        <input type="text" id="location" name="location" value={form.location} onChange={handleChange} required />
                        <p className="help-text">{t.helpLocation}</p>
                      </div>
                    </div>
                    <div className="field-group">
                      <label htmlFor="machine">{t.labelMachine} <span className="req">*</span></label>
                      <input type="text" id="machine" name="machine" value={form.machine} onChange={handleChange} required />
                      <p className="help-text">{t.helpMachine}</p>
                    </div>
                    {!eu && stateFields}
                  </fieldset>

                  <fieldset className="form-section">
                    <legend>{t.legendDates}</legend>
                    <div className="field-pair">
                      <div className="field-group">
                        <label htmlFor="date">{t.labelDate} <span className="req">*</span></label>
                        <input type="date" id="date" name="date" value={form.date} onChange={handleChange} required />
                        {t.helpDate && <p className="help-text">{t.helpDate}</p>}
                      </div>
                      <div className="field-group">
                        <label htmlFor="nextdue">{t.labelNext} {eu ? <span className="optional">{t.optional}</span> : <span className="req">*</span>}</label>
                        <input type="date" id="nextdue" name="nextdue" value={form.nextdue} onChange={handleChange} required={!eu} />
                        <p className="help-text">{formRule && formRule.country === 'CA' ? st.helpNextCa : t.helpNext}</p>
                      </div>
                    </div>
                    {basisFields}
                  </fieldset>

                  <fieldset className="form-section">
                    <legend>{eu ? t.legendRecord : st.legendWork}</legend>
                    {eu ? (
                      <>
                        <div className="field-group">
                          <label htmlFor="operation">{t.labelOperation} <span className="req">*</span></label>
                          <select id="operation" name="operation" value={form.operation} onChange={handleChange}>
                            <option value="clean">{t.opClean}</option>
                            <option value="disinfect">{t.opDisinfect}</option>
                            <option value="full">{t.opFull}</option>
                          </select>
                        </div>
                        <p className="help-text rule-note-eu">{t.ruleNote}</p>
                        <div className="field-group">
                          <label htmlFor="sanitizer">{t.labelSanitizer} <span className="req">*</span></label>
                          <input type="text" id="sanitizer" name="sanitizer" value={form.sanitizer} onChange={handleChange} placeholder={t.phSanitizer} required />
                        </div>
                        <div className="field-pair">
                          <div className="field-group">
                            <label htmlFor="concentration">{t.labelConcentration} <span className="req">*</span></label>
                            <input type="text" id="concentration" name="concentration" value={form.concentration} onChange={handleChange} placeholder={t.phConcentration} required />
                          </div>
                          <div className="field-group">
                            <label htmlFor="contact">{t.labelContact} <span className="req">*</span></label>
                            <input type="text" id="contact" name="contact" value={form.contact} onChange={handleChange} placeholder={t.phContact} required />
                          </div>
                        </div>
                        <div className="field-group">
                          <label htmlFor="temp">{t.labelTemp} <span className="req">*</span></label>
                          <input type="text" id="temp" name="temp" value={form.temp} onChange={handleChange} placeholder={t.phTemp} required />
                        </div>
                        <div className="field-group">
                          <label htmlFor="visual">{t.labelVisual} <span className="req">*</span></label>
                          <select id="visual" name="visual" value={form.visual} onChange={handleChange} required>
                            <option value="">—</option>
                            <option value="ok">{t.visOk}</option>
                            <option value="fail">{t.visFail}</option>
                          </select>
                        </div>
                        <div className="field-group">
                          <label htmlFor="corrective">{t.labelCorrective} <span className="optional">{t.optional}</span></label>
                          <input type="text" id="corrective" name="corrective" value={form.corrective} onChange={handleChange} placeholder={t.phCorrective} />
                        </div>
                        <div className="field-group">
                          <label htmlFor="parts">{t.labelParts} <span className="optional">{t.optional}</span></label>
                          <input type="text" id="parts" name="parts" value={form.parts} onChange={handleChange} placeholder={t.phParts} />
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="help-text work-help">{st.helpWork}</p>
                        <div className="checks" data-field="steps">
                          {stepsFor(form.machineType).map(([k, label]) => {
                            const on = form.steps.split(',').includes(k)
                            return (
                              <label key={k} className="check">
                                <input
                                  type="checkbox"
                                  checked={on}
                                  onChange={() => {
                                    const cur = form.steps.split(',').filter(Boolean)
                                    const nextSteps = on ? cur.filter((x) => x !== k) : [...cur, k]
                                    handleChange({ target: { name: 'steps', value: nextSteps.join(',') } })
                                  }}
                                />
                                <span>{label}</span>
                              </label>
                            )
                          })}
                          {(() => {
                            const on = form.steps.split(',').includes('other')
                            return (
                              <>
                                <label className="check">
                                  <input
                                    type="checkbox"
                                    checked={on}
                                    onChange={() => {
                                      const cur = form.steps.split(',').filter(Boolean)
                                      const nextSteps = on ? cur.filter((x) => x !== 'other') : [...cur, 'other']
                                      handleChange({ target: { name: 'steps', value: nextSteps.join(',') } })
                                      if (!on) setTimeout(() => document.getElementById('stepsOther')?.focus(), 0)
                                    }}
                                  />
                                  <span>{st.labelOtherStep}</span>
                                </label>
                                {on && (
                                  <div className="check-other">
                                    <label htmlFor="stepsOther" className="sr-only">{st.labelOtherStepText}</label>
                                    <input type="text" id="stepsOther" name="stepsOther" value={form.stepsOther} onChange={handleChange} placeholder={st.phOtherStep} maxLength={200} />
                                  </div>
                                )}
                              </>
                            )
                          })()}
                        </div>
                        <div className="field-group">
                          <label htmlFor="sanitizerUs">{st.labelSanitizerUs}</label>
                          <input type="text" id="sanitizerUs" name="sanitizer" value={form.sanitizer} onChange={handleChange} placeholder={st.phSanitizerUs} />
                        </div>
                        <div className="field-row field-row-2">
                          <div className="field-group">
                            <label htmlFor="ppmUs">{st.labelPpm}</label>
                            <input type="text" id="ppmUs" name="concentration" value={form.concentration} onChange={handleChange} placeholder={st.phPpm} />
                          </div>
                          <div className="field-group">
                            <label htmlFor="contactUs">{st.labelContactUs}</label>
                            <input type="text" id="contactUs" name="contact" value={form.contact} onChange={handleChange} placeholder={st.phContactUs} />
                          </div>
                        </div>
                        <div className="field-group">
                          <label htmlFor="result">{st.labelResult}</label>
                          <select id="result" name="result" value={form.result} onChange={handleChange}>
                            <option value="">—</option>
                            <option value="ok" disabled={lockoutFailed}>{st.resultOk}</option>
                            <option value="deficient">{st.resultDeficient}</option>
                          </select>
                        </div>
                        {(form.result === 'deficient' || lockoutFailed) && (
                          <div className="field-group">
                            <label htmlFor="correctiveUs">{st.labelDeficiency} {lockoutFailed && <span className="req">*</span>}</label>
                            <input type="text" id="correctiveUs" name="corrective" value={form.corrective} onChange={handleChange} placeholder={st.phDeficiency} />
                          </div>
                        )}
                        {form.template === 'detailed' && (
                          <>
                            <div className="field-group">
                              <label htmlFor="tempOpt">{t.labelTemp} <span className="optional">{t.optional}</span></label>
                              <input type="text" id="tempOpt" name="temp" value={form.temp} onChange={handleChange} placeholder={t.phTemp} />
                            </div>
                            <div className="field-group">
                              <label htmlFor="partsOpt">{t.labelParts} <span className="optional">{t.optional}</span></label>
                              <input type="text" id="partsOpt" name="parts" value={form.parts} onChange={handleChange} placeholder={t.phParts} />
                            </div>
                          </>
                        )}
                        {form.template === 'photo' && (
                          <div className="field-group">
                            <label htmlFor="photoOpt">{t.labelPhoto} <span className="optional">{t.optional}</span></label>
                            <input type="text" id="photoOpt" name="photo" value={form.photo} onChange={handleChange} placeholder={t.phPhoto} />
                          </div>
                        )}
                      </>
                    )}
                    <div className="field-group">
                      <label htmlFor="notes">{t.labelNotes} <span className="optional">{t.optional}</span></label>
                      <textarea id="notes" name="notes" rows="3" value={form.notes} onChange={handleChange} />
                    </div>
                  </fieldset>

                  <fieldset className="form-section">
                    <legend>{t.legendTech}</legend>
                    <div className="field-pair">
                      <div className="field-group">
                        <label htmlFor="business">{t.labelBusiness} <span className="req">*</span></label>
                        <input type="text" id="business" name="business" value={form.business} onChange={handleChange} required />
                      </div>
                      <div className="field-group">
                        <label htmlFor="tech">{t.labelTech} <span className="req">*</span></label>
                        <input type="text" id="tech" name="tech" value={form.tech} onChange={handleChange} required />
                      </div>
                    </div>
                    {eu ? (
                      <div className="field-group">
                        <label htmlFor="initials">{t.labelInitials} <span className="optional">{t.optional}</span></label>
                        <input type="text" id="initials" name="initials" value={form.initials} onChange={handleChange} />
                      </div>
                    ) : (
                      <div className="field-row">
                        <div className="field-group">
                          <label htmlFor="techId">{st.labelTechId}</label>
                          <input type="text" id="techId" name="techId" value={form.techId} onChange={handleChange} placeholder={st.phTechId} />
                        </div>
                        <div className="field-group">
                          <label htmlFor="initialsUs">{st.labelInitials}</label>
                          <input type="text" id="initialsUs" name="initials" value={form.initials} onChange={handleChange} maxLength={4} />
                        </div>
                        <div className="field-group">
                          <label htmlFor="phone">{st.labelPhone}</label>
                          <input type="tel" id="phone" name="phone" value={form.phone} onChange={handleChange} autoComplete="tel" />
                        </div>
                      </div>
                    )}
                    <div className="field-group">
                      <span className="label">{t.labelSignature} <span className="optional">{t.optional}</span></span>
                      <SignaturePad key={sigKey} value={form.signature} onChange={(v) => { if (saved) setSaved(null); setForm((f) => ({ ...f, signature: v })) }} t={t} />
                    </div>
                  </fieldset>

                    </>
                  )}

                  <button type="button" className="btn form-next" onClick={() => { setPane('preview'); document.getElementById('generator')?.scrollIntoView({ behavior: 'smooth' }) }}>{t.btnToPreview}</button>
                </form>
              </div>

              <div className="gen-preview" id="pane-preview" role="tabpanel" aria-labelledby="tab-preview">
                <div className="save-box">
                  {!saved && (
                    <p className={`missing-note${missing.length ? '' : ' is-ready'}`} role="status">{t.missing(missing.length)}</p>
                  )}
                  {!supabase ? (
                    <>
                      <p className="demo-note">{t.demoNote}</p>
                      <div className="preview-actions">
                        <button type="button" className="btn" onClick={() => window.print()}>{t.btnPrint}</button>
                      </div>
                    </>
                  ) : saved ? (
                    <>
                      <p className="save-status">{t.savedAs} <strong className="num">{saved.number}</strong></p>
                      <p className="help-text">{t.savedHelp}</p>
                      <div className="preview-actions">
                        <button type="button" className="btn" onClick={() => window.print()}>{t.btnPrint}</button>
                      </div>
                      <p className="after-issue">
                        {!custom && form.client && (
                          <button type="button" className="btn btn-quiet btn-small" onClick={() => startVisit(form, { keepMachine: false })}>{RECORDS_TEXT[lang].nextHere}</button>
                        )}
                        <button type="button" className="link-btn" onClick={startNew}>{t.btnNew}</button>
                      </p>
                    </>
                  ) : session ? (
                    <>
                      <button type="button" className="btn" onClick={saveCertificate} disabled={saveState === 'saving'}>
                        {saveState === 'saving' ? t.saving : t.btnSaveCert}
                      </button>
                      <p className="help-text">{t.saveHelp}</p>
                    </>
                  ) : (
                    <>
                      <button type="button" className="btn" onClick={openSignIn}>{t.btnSignInToSave}</button>
                      <p className="draft-print">
                        <button type="button" className="link-btn" onClick={() => window.print()}>{t.btnPrintDraft}</button>
                        <span className="help-text">{t.printDraftNote}</span>
                      </p>
                    </>
                  )}
                  {saveState === 'error' && <p className="save-error" role="alert">{t.saveError}</p>}
                  {session && saveState === 'limit' && (
                    <p className="save-error" role="alert">
                      {t.freeLimitReached} <a href="#pricing">{t.seePricing}</a>
                    </p>
                  )}
                </div>
                <Certificate data={form} layout={layout} t={t} lang={lang} certNum={certNum || t.draftNumber} code={saved?.code} verifyUrl={saved ? verifyLink(saved.number, saved.code) : null} storedQr={saved ? qrPublicUrl(saved.number, saved.code) : ''}
                  onPick={saved ? undefined : editField} active={activeField} missing={missing}
                  id="print-certificate" className={`is-print${saved ? '' : ' is-draft'}`} />
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="band">
          <div className="container">
            <h2>{t.priceTitle}</h2>
            <p className="subtitle">{t.priceSub}</p>
            {!session && (
              <div className="price-start">
                <a href="#generator" className="btn">{t.heroCtaGen}</a>
                <p className="help-text">{t.freeNote}</p>
              </div>
            )}
            <div className="pricing">
              <div className="price-card featured">
                <h3>{t.priceFounding}</h3>
                <p className="price">$29 <span>{t.pricePer}</span></p>
                <p className="help-text">{t.perDay}</p>
                <ul className="features">
                  <li>{t.featUnlimited}</li>
                  <li>{t.featQr}</li>
                  <li>{t.featReminders}</li>
                  <li>{t.featHistory}</li>
                  <li>{t.featBranding}</li>
                  <li>{t.featLocked}</li>
                  <li>{t.featFirst}</li>
                </ul>
                <a href={checkoutUrl(FOUNDING_CHECKOUT)} className="btn">{t.btnClaim}</a>
              </div>
              <div className="price-card">
                <h3>{t.priceMonthly}</h3>
                <p className="price">$49 <span>{t.pricePer}</span></p>
                <ul className="features">
                  <li>{t.featUnlimited}</li>
                  <li>{t.featQr}</li>
                  <li>{t.featReminders}</li>
                  <li>{t.featHistory}</li>
                  <li>{t.featBranding}</li>
                </ul>
                <a href={checkoutUrl(MONTHLY_CHECKOUT)} className="btn btn-quiet">{t.btnTrial}</a>
              </div>
            </div>
            <p className="price-note"><strong>{t.refundNote}</strong></p>
            <p className="help-text price-note">{t.sellerLine} <a href="/terms">{FOOTER_TEXT[lang].terms}</a> · <a href="/privacy">{FOOTER_TEXT[lang].privacy}</a></p>
          </div>
        </section>

        <section id="faq" aria-labelledby="faq-heading">
          <div className="container narrow">
            <h2 id="faq-heading">{t.faqTitle}</h2>
            <div className="faq-list">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <details className="faq-item" key={n}>
                  <summary>{t[`faq${n}q`]}</summary>
                  <div className="faq-content"><div><p>{t[`faq${n}a`]}</p></div></div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {!session && (
          <section id="start" className="band closing" aria-labelledby="start-heading">
            <div className="container">
              <h2 id="start-heading">{t.closeTitle}</h2>
              <p className="subtitle">{t.closeText}</p>
              <a href="#generator" className="btn">{t.heroCtaGen}</a>
            </div>
          </section>
        )}
      </main>

      <SiteFooter lang={lang} />
    </>
  )
}
