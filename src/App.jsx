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
import HeaderMenu from './HeaderMenu.jsx'
import Records, { todayIso, daysBetween } from './Records'
import { RECORDS_TEXT } from './recordsText'
import { FORM_ERRORS, FORM_TEXT, wrongDates } from './formText'
import Choice from './Choice'
import { countStep } from './formSteps'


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
  { labels: { en: 'What inspectors look for', es: 'Qué buscan los inspectores', fr: 'Ce que vérifient les inspecteurs', de: 'Was Kontrolleure prüfen' }, aliases: ['inspectors', 'inspectores', 'inspecteurs', 'inspektoren'], paths: { en: '/what-inspectors-look-for', es: '/es/que-buscan-los-inspectores', fr: '/fr/ce-que-recherchent-les-inspecteurs', de: '/de/was-inspektoren-pruefen' } },
  { labels: { en: 'How to verify a certificate', es: 'Cómo verificar un certificado', fr: 'Comment vérifier un certificat', de: 'Bescheinigung prüfen' }, aliases: ['zertifikat', 'verify', 'verificar', 'vérifier', 'verifizieren', 'qr'], paths: { en: '/how-to-verify-certificate', es: '/es/como-verificar-certificado', fr: '/fr/comment-verifier-un-certificat', de: '/de/zertifikat-verifizieren' } },
  { labels: { en: 'Soft-serve vs frozen yogurt', es: 'Helado soft y yogur helado', fr: 'Glace à l’italienne et yaourt glacé', de: 'Softeis und Frozen Yogurt' }, aliases: ['yogurt', 'yogur', 'yaourt'], paths: { en: '/soft-serve-vs-frozen-yogurt-cleaning', es: '/es/diferencias-soft-serve-yogurt-helado', fr: '/fr/differences-soft-serve-yaourt-glace', de: '/de/unterschiede-soft-serve-frozen-yogurt' } },
  { labels: { en: 'Heat-treatment machines', es: 'Máquinas de tratamiento térmico', fr: 'Machines à traitement thermique', de: 'Maschinen mit Wärmebehandlung' }, aliases: ['heat', 'térmico', 'thermique', 'wärme'], paths: { en: '/heat-treatment-soft-serve-machines', es: '/es/maquinas-tratamiento-termico', fr: '/fr/machines-traitement-thermique', de: '/de/waermebehandlungs-soft-serve-maschinen' } },
  { labels: { en: 'HACCP principles', es: 'Principios HACCP', fr: 'Principes HACCP', de: 'HACCP-Grundsätze' }, aliases: ['haccp'], paths: { en: '/haccp-soft-serve', es: '/es/haccp-soft-serve', fr: '/fr/haccp-soft-serve', de: '/de/haccp-soft-serve' } },
  { labels: { en: 'ISO 22000', es: 'ISO 22000', fr: 'ISO 22000', de: 'ISO 22000' }, aliases: ['iso', '22000'], paths: { en: '/iso-22000-soft-serve', es: '/es/iso-22000-soft-serve', fr: '/fr/iso-22000-soft-serve', de: '/de/iso-22000-soft-serve' } },
  { labels: { en: 'Australia', es: 'Australia', fr: 'Australie', de: 'Australien' }, aliases: ['au', 'oz', 'fsanz'], paths: { en: '/au-soft-serve-cleaning' } },
  { labels: { en: 'ISO 22002 prerequisite programmes', es: 'ISO 22002: programas de prerrequisitos', fr: 'ISO 22002 : programmes prérequis', de: 'ISO 22002: Präventivprogramme' }, aliases: ['iso 22002', 'prp', 'prps', '22002'], paths: { en: '/iso-22002-soft-serve' } },
  { labels: { en: 'Codex CXC 1-1969', es: 'Codex CXC 1-1969', fr: 'Codex CXC 1-1969', de: 'Codex CXC 1-1969' }, aliases: ['codex', 'cxc', 'food hygiene'], paths: { en: '/codex-food-hygiene-soft-serve' } },
  { labels: { en: 'NSF/ANSI 6 dispensing freezers', es: 'NSF/ANSI 6: máquinas dispensadoras de helado', fr: 'NSF/ANSI 6 : distributeurs de produits glacés', de: 'NSF/ANSI 6: Ausgabegeräte für Speiseeis' }, aliases: ['nsf', 'ansi 6', 'dispensing freezer'], paths: { en: '/nsf-ansi-6-dispensing-freezers' } },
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


const FOUNDING_CHECKOUT = 'https://buy.stripe.com/00w6oJ4FT5EQcagfi77Vm00'
const MONTHLY_CHECKOUT = 'https://buy.stripe.com/6oUeVf1tH6IU8Y4d9Z7Vm01'
const CHECKOUTS = { founding: FOUNDING_CHECKOUT, monthly: MONTHLY_CHECKOUT }
const FREE_CERT_LIMIT = 5

// The plan someone picked before signing in. In localStorage, because the link in a sign-in
// email opens a new tab. Dropped after an hour, when that link stops working too.
const PLAN_KEY = 'ssc-plan'
const keepPlan = (plan) => { try { window.localStorage.setItem(PLAN_KEY, JSON.stringify({ plan, at: Date.now() })) } catch { /* storage blocked: they pick it again after signing in */ } }
const dropPlan = () => { try { window.localStorage.removeItem(PLAN_KEY) } catch { /* nothing stored */ } }
const takePlan = () => {
  try {
    const { plan, at } = JSON.parse(window.localStorage.getItem(PLAN_KEY))
    dropPlan()
    return CHECKOUTS[plan] && Date.now() - at < 3600e3 ? plan : null
  } catch { return null }
}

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
function SignaturePad({ value, onChange, t, describedBy }) {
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
        aria-describedby={describedBy}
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
// Set when a confirm link is sent, so opening it leads back to the waiting certificate.
const CONFIRM_KEY = 'ssc-confirming'
// The link from a sign-in email, left by /auth/confirm (src/confirm.js).
const LINK_KEY = 'ssc.link'
const cameToConfirm = () => {
  try {
    const waiting = window.localStorage.getItem(CONFIRM_KEY) === '1'
    window.localStorage.removeItem(CONFIRM_KEY)
    return waiting
  } catch { return false }
}
const backToCertificate = () => setTimeout(() => document.getElementById('generator')?.scrollIntoView(), 0)
// The technician's own details: the same on every certificate, so they are asked for once.
const OWN_FIELDS = ['business', 'tech', 'techId', 'initials', 'phone']
const ownDetails = (f) => Object.fromEntries(OWN_FIELDS.filter((k) => typeof f[k] === 'string' && f[k]).map((k) => [k, f[k]]))
const TEMPLATES = ['standard', 'detailed', 'photo', 'custom']
// Old links, drafts and records can name the templates "detailed" and "photo".
// Both are now the standard form with its extra details open.
const formTemplate = (template) => (template === 'custom' ? 'custom' : 'standard')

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
const MENU_FOLDS = '(max-width: 1000px)'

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
          <p className="footer-contact"><a href={`mailto:${CONTACT}`}>{f.contact}{lang === 'fr' ? ' : ' : ': '}{CONTACT}</a></p>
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
    ...(data.result || missing.includes('result') ? [[st.certResult, data.result === 'deficient' ? st.resultDeficient.replace(' (see below)', '') : data.result ? st.resultOk : '', ['result']]] : []),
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
  const workMissing = missing.includes('steps') || missing.includes('stepsOther')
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
          {!compact && (doneSteps.length > 0 || workMissing) && (
            <div className={`cert-work${active === 'steps' || active === 'stepsOther' ? ' is-active' : ''}`}>
              <p className="cert-work-title">{st.certWork}</p>
              {doneSteps.length > 0 && <ul>{doneSteps.map(([k, label]) => <li key={k}>{label}</li>)}</ul>}
              {workMissing && show('', ['steps', 'stepsOther'], st.certWork)}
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

const DEMO_VIDEO_URL = 'https://youtu.be/-1uAminbS5o'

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
          // Today's date and the due date it brings are filled in for everyone, and own details come from the last certificate, so they alone aren't a draft.
          const anything = Object.entries(keep).some(([k, v]) => v && v !== f[k] && k !== 'nextdue' && !OWN_FIELDS.includes(k) && !(k === 'date' && v === todayIso()))
          if (anything) { setDraftRestored(true); setSigKey((k) => k + 1) }
          // Drafts from before the basis and the three lockout answers were asked for.
          if (['yes', 'no'].includes(keep.lockout)) keep.lockout = ''
          if (!keep.intervalBasis) keep.intervalBasis = defaultBasis(keep.usState, keep.machineType)
          return { ...f, ...keep, template: formTemplate(keep.template) }
        })
      }
    } catch { /* no draft or storage blocked */ }
    const picked = templateFromUrl()
    if (picked) {
      setForm((f) => ({ ...f, template: formTemplate(picked) }))
      if (picked === 'detailed' || picked === 'photo') setMoreOpen(true)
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
  // Field errors: blank fields are named once issuing was tried, wrong dates as soon as the field is left.
  const [moreOpen, setMoreOpen] = useState(false) // "Add more details" on the US form
  const [tried, setTried] = useState(false)
  const [left, setLeft] = useState([])
  const resetErrors = () => { setTried(false); setLeft([]) }
  // An empty form for a new visit. The technician's own details stay.
  const emptyVisit = (extra = {}) => {
    setForm((f) => withToday({ ...emptyForm.current, ...ownDetails(f), ...extra }))
    setVisitFrom('')
    nextdueTouched.current = false
    setSaved(null)
    setDraftRestored(false)
    resetErrors()
    setSigKey((k) => k + 1)
  }
  const [cleared, setCleared] = useState(null) // what "Clear the form" removed, until the next edit
  const clearForm = () => {
    const touched = nextdueTouched.current
    emptyVisit()
    setCleared({ form, touched })
    try { window.localStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ }
  }
  const undoClear = () => {
    setForm(cleared.form)
    nextdueTouched.current = cleared.touched
    setCleared(null)
    setSigKey((k) => k + 1)
  }
  const [session, setSession] = useState(null)
  const [used, setUsed] = useState(null) // certificates issued so far on the free offer; null = not known, or paid
  // Signed in: fill in the technician's own details from their last certificate,
  // and count the free certificates used, so the limit is no surprise at the end.
  const userId = session?.user?.id
  // Signed in from an email link or Google: the server remembers that this address is confirmed.
  useEffect(() => {
    if (userId) supabase.rpc('confirm_my_email').then(() => {}, () => {})
  }, [userId])
  useEffect(() => {
    setUsed(null)
    if (!userId) return
    let live = true
    supabase.from('certificates').select('fields', { count: 'exact' }).order('created_at', { ascending: false }).limit(1)
      .then(async ({ data, count }) => {
        if (live && typeof count === 'number' && !isPaidUser(session.user)) {
          // The stored session can be older than the payment, so ask the server before saying the limit is reached.
          const paid = count >= FREE_CERT_LIMIT && isPaidUser((await supabase.auth.getUser()).data?.user)
          if (live && !paid) setUsed(count)
        }
        const own = ownDetails(data?.[0]?.fields || {})
        if (!live || !Object.keys(own).length) return
        // Someone typed other details on this form: leave them alone.
        setForm((f) => (OWN_FIELDS.some((k) => f[k] && own[k] && f[k] !== own[k]) ? f : { ...f, ...own }))
      })
    return () => { live = false }
  }, [userId])
  const signOut = () => {
    // On a shared phone the next technician must not issue under this one's name.
    setForm((f) => ({ ...f, ...Object.fromEntries([...OWN_FIELDS, 'signature'].map((k) => [k, ''])) }))
    setSaved(null)
    setSigKey((k) => k + 1)
    setSaveState('idle')
    setConfirmMail('')
    supabase.auth.signOut()
  }
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [saveState, setSaveState] = useState('idle') // idle | sending | sent | saving | error | limit | confirm | exists | no-account | wrong-password | link-failed
  const [confirmMail, setConfirmMail] = useState('') // '' | sending | sent | error
  const [pane, setPane] = useState('form')
  const generatorRef = useRef(null)
  useEffect(() => {
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      countStep('seen')
      seen.disconnect()
    }, { rootMargin: '0px 0px -40% 0px' })
    seen.observe(generatorRef.current)
    return () => seen.disconnect()
  }, [])
  useEffect(() => { if (pane === 'preview') countStep('preview') }, [pane])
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

  // Closed without signing in: forget the picked plan, unless a link is on its way to their inbox.
  const dismissSignIn = () => {
    if (saveState !== 'sent') dropPlan()
    closeSignIn()
  }

  // A payment must belong to an account, or nothing gets unlocked. So the account comes first.
  const [buying, setBuying] = useState(false)
  const choosePlan = (plan) => {
    keepPlan(plan)
    setBuying(true)
    setAuthMode('signup')
    setSaveState('idle')
    setSignInOpen(true)
    if (window.matchMedia(MENU_FOLDS).matches) setMenuOpen(true)
  }

  const openAuth = (mode) => {
    dropPlan()
    setBuying(false)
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
        if (cameToConfirm()) backToCertificate()
        else setPanel('records')
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
      }
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    const hash = window.location.hash
    if (hash !== '#account' && hash !== '#records') return
    if (cameToConfirm()) backToCertificate()
    else setPanel(hash === '#account' ? 'account' : 'records')
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  }, [session])

  // Signed in after picking a plan: on to the payment page, unless they already pay.
  useEffect(() => {
    // Signing in reaches every open tab. Only the one they are looking at goes to payment.
    if (!session || document.visibilityState !== 'visible') return
    const plan = takePlan()
    if (!plan) return
    supabase.auth.getUser().catch(() => ({})).then(({ data }) => {
      if (isPaidUser(data?.user ?? session.user)) setPanel('account')
      else window.location.assign(checkoutUrl(CHECKOUTS[plan]))
    })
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

  // Someone opened the link in a sign-in email. It waits for a press, because mail scanners
  // open links too and each link works once. state: ready | sending | failed
  const [emailLink, setEmailLink] = useState(null)
  useEffect(() => {
    if (!supabase) return
    try {
      const link = JSON.parse(window.sessionStorage.getItem(LINK_KEY))
      if (link) setEmailLink({ ...link, state: link.token_hash ? 'ready' : 'failed' })
    } catch { /* nothing waiting */ }
  }, [])
  const closeEmailLink = () => {
    try { window.sessionStorage.removeItem(LINK_KEY) } catch { /* nothing stored */ }
    setEmailLink(null)
  }
  const openEmailLink = async () => {
    setEmailLink((l) => ({ ...l, state: 'sending' }))
    const { error } = await supabase.auth.verifyOtp({ token_hash: emailLink.token_hash, type: emailLink.type })
    if (error) {
      try { window.sessionStorage.removeItem(LINK_KEY) } catch { /* nothing stored */ }
      setEmailLink((l) => ({ ...l, state: 'failed' }))
      return
    }
    closeEmailLink()
    supabase.rpc('confirm_my_email').then(() => {}, () => {})
    if (cameToConfirm()) backToCertificate()
    else setPanel('account')
  }
  useEffect(() => {
    if (!emailLink) return
    const onKey = (e) => { if (e.key === 'Escape') closeEmailLink() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [emailLink])

  // The page behind the account and records dialogs stays still. The padding stands in for the
  // scrollbar that disappears, so nothing jumps sideways.
  const panelOpen = Boolean((session && panel) || emailLink)
  useEffect(() => {
    if (!panelOpen) return
    const { body, documentElement } = document
    body.style.setProperty('--scrollbar', `${window.innerWidth - documentElement.clientWidth}px`)
    body.classList.add('panel-open')
    return () => {
      body.classList.remove('panel-open')
      body.style.removeProperty('--scrollbar')
    }
  }, [panelOpen])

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
      if (!accountRef.current?.contains(e.target)) dismissSignIn()
    }
    const onKey = (e) => { if (e.key === 'Escape') dismissSignIn() }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [signInOpen, saveState])

  // Same email, sign-in form: the password or an emailed link gets them in.
  const accountExists = () => {
    setAuthMode('signin')
    setPassword('')
    setSaveState('exists')
  }

  // For people who don't know their password, or signed up before passwords.
  const sendSignInLink = async () => {
    if (!document.getElementById('signin-email').reportValidity()) return
    setSaveState('sending')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}${window.location.pathname}${window.location.search}` },
    })
    if (error) {
      setSaveState(error.code === 'otp_disabled' ? 'no-account' : 'link-failed')
      return
    }
    setSentKind('signin')
    setSaveState('sent')
  }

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
        if (error.code === 'user_already_exists') accountExists()
        else setSaveState('error')
        return
      }
      // While email confirmation is required, Supabase answers a sign-up for an existing
      // account as if it worked, but sends nothing. Only the empty identities list tells.
      if (!data.session && data.user?.identities?.length === 0) {
        accountExists()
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
      setSaveState(missing ? 'wrong-password' : 'error')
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

  // Before the first certificate: a link to the address they signed up with.
  const sendConfirmMail = async () => {
    setConfirmMail('sending')
    const { error } = await supabase.auth.signInWithOtp({
      email: session.user.email,
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}${window.location.pathname}${window.location.search}` },
    })
    if (!error) try { window.localStorage.setItem(CONFIRM_KEY, '1') } catch { /* the link then opens My records */ }
    setConfirmMail(error ? 'error' : 'sent')
  }

  const saveCertificate = async () => {
    // An issued certificate can't be changed, so every required line must be filled in and possible first.
    if (missing.length || wrong.length) {
      setSaveState('idle')
      setTried(true)
      countStep('blocked')
      const inForm = [...document.getElementById('pane-form').querySelectorAll('[name], [data-field]')].map((el) => el.getAttribute('name') || el.dataset.field)
      editField(inForm.find((k) => missing.includes(k) || wrong.includes(k)) || missing[0] || wrong[0])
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
        countStep('free_limit')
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
    if (error) {
      const unconfirmed = /email not confirmed/i.test(error.message || '')
      setSaveState(unconfirmed ? 'confirm' : 'error')
      if (unconfirmed && confirmMail !== 'sent') sendConfirmMail()
      return
    }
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
    setUsed((n) => (n === null ? n : n + 1))
    countStep('issued')
  }

  // A new visit from a past record: same client, machine and technician, today's date.
  // keepMachine false = the next machine at the same client.
  const startVisit = (prev, { keepMachine = true } = {}) => {
    const carry = ['template', 'operation', 'business', 'client', 'location', 'machine', 'usState', 'machineType', 'tech', 'techId', 'phone', 'sanitizer', 'concentration', 'contact']
    const next = { ...emptyForm.current }
    for (const k of carry) if (typeof prev[k] === 'string' && prev[k]) next[k] = prev[k]
    next.template = 'standard'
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
    resetErrors()
    setCleared(null)
    setVisitFrom(keepMachine ? next.machine : '')
    setSigKey((k) => k + 1)
    setPane('form')
    setTimeout(() => {
      document.getElementById('generator')?.scrollIntoView({ behavior: 'smooth' })
      if (!keepMachine) document.getElementById('machine')?.focus({ preventScroll: true })
    }, 0)
  }

  const openSignIn = () => { countStep('sign_in'); openAuth('signin') }

  const startNew = () => {
    emptyVisit({ template: form.template })
    setSaveState('idle')
    setPane('form')
    setTimeout(() => {
      document.getElementById('generator')?.scrollIntoView({ behavior: 'smooth' })
      document.querySelector('#pane-form [name="client"]')?.focus({ preventScroll: true })
    }, 0)
  }

  // The next-due date follows the state rule until the technician edits it by hand.
  const nextdueTouched = useRef(false)
  const handleChange = (e) => {
    if (saved) setSaved(null)
    setCleared(null)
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
      : ['client', 'location', 'machine', 'usState', ...stateRequired, 'date', 'nextdue', 'steps', ...(form.steps.split(',').includes('other') ? ['stepsOther'] : []), 'result', 'business', 'tech']
  const missing = required.filter((k) => !form[k].trim())
  // Dates that can't be true, for the dates this form shows.
  const wrong = wrongDates({
    date: form.date,
    nextdue: !custom || layout.some((f) => f.key === 'nextdue') ? form.nextdue : '',
    heatCycle: !eu && formRule?.extra.heatCycle ? form.heatCycle : '',
  }, todayIso())
  const errorText = (name) => {
    const e = FORM_ERRORS[lang]
    // Moving the service date can make the next due date wrong, so leaving either one counts.
    if (wrong.includes(name)) return tried || left.includes(name) || (name === 'nextdue' && left.includes('date')) ? e.wrong[name] : ''
    if (!tried || !missing.includes(name)) return ''
    return name === 'signature' ? t.signatureNeeded : e[name]
  }
  const fieldError = (name) => errorText(name) && <p className="field-error" id={`err-${name}`}>{errorText(name)}</p>
  // What screen readers hear with a field: its error, then its help line.
  const describe = (name, hasHelp) => {
    const error = errorText(name)
    return {
      'aria-invalid': error ? true : undefined,
      'aria-describedby': [error && `err-${name}`, hasHelp && `help-${name}`].filter(Boolean).join(' ') || undefined,
    }
  }
  const [activeField, setActiveField] = useState('')
  // A line on the certificate was chosen: go to its field (on phones, back to the form pane).
  const editField = (name) => {
    setPane('form')
    setTimeout(() => {
      const root = document.getElementById('pane-form')
      const el = root.querySelector(`[name="${name}"], [data-field="${name}"]`)
      if (!el) return
      if (el.closest('details')) el.closest('details').open = true
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
      const target = el.matches('input, select, textarea') ? el : el.querySelector('input, canvas')
      target?.focus({ preventScroll: true })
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

  const planButton = (plan, label, className) => {
    if (session && !accountPaid) return <a href={checkoutUrl(CHECKOUTS[plan])} className={className}>{label}</a>
    return <button type="button" className={className} onClick={() => (session ? setPanel('account') : choosePlan(plan))}>{label}</button>
  }

  const sample = { ...SAMPLE, notes: t.sampleNotes, parts: t.sampleParts || SAMPLE.parts }
  const sampleNum = 'SSC-DEMO-0042'
  const langs = [['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch']]

  const x = FORM_TEXT[lang]
  const mark = (required) => (required ? <span className="req">*</span> : <span className="optional">{t.optional}</span>)
  // One labelled field, with its error and help line under it.
  const field = (name, label, { required = false, help = '', ...input } = {}) => (
    <div className="field-group">
      <label htmlFor={name}>{label} {mark(required)}</label>
      <input type="text" id={name} name={name} value={form[name]} onChange={handleChange} required={required} {...describe(name, help)} {...input} />
      {fieldError(name)}
      {help && <p className="help-text" id={`help-${name}`}>{help}</p>}
    </div>
  )
  const choice = (name, label, options, { required = false, help } = {}) => (
    <Choice name={name} value={form[name]} options={options} onChange={handleChange} label={<>{label} {mark(required)}</>} required={required} help={help} error={errorText(name)} />
  )
  const yesNo = [['yes', st.yes], ['no', st.no]]
  const businessField = field('business', t.labelBusiness, { required: true, autoComplete: 'organization' })
  const dateField = field('date', t.labelDate, { required: true, type: 'date', max: origin ? todayIso() : undefined, help: t.helpDate })
  const techField = field('tech', t.labelTech, { required: true, autoComplete: 'name' })
  const signatureField = (
    <div className="field-group">
      <span className="label">{t.labelSignature} {mark(custom)}</span>
      <SignaturePad key={sigKey} value={form.signature} onChange={(v) => { if (saved) setSaved(null); setForm((f) => ({ ...f, signature: v })) }} t={t} describedBy={errorText('signature') ? 'err-signature' : undefined} />
      {fieldError('signature')}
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
          label={<>{st.labelState} {mark(!custom)}</>}
          listLabel={st.labelState}
          help={st.helpState}
          emptyText={st.noMatch}
          required={!custom}
          error={errorText('usState')}
        />
      </div>
      {(!custom || formRule) && (
        <Choice name="machineType" value={form.machineType} options={[['heat', st.typeHeat], ['standard', st.typeStandard]]} onChange={handleChange} label={<>{st.labelMachineType} {mark(true)}</>} required help={st.helpMachineType} />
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
              <div className="with-button">
                <input type="date" id="heatCycle" name="heatCycle" value={form.heatCycle === 'unknown' ? '' : form.heatCycle} onChange={handleChange} max={origin ? todayIso() : undefined} disabled={form.heatCycle === 'unknown'} required {...describe('heatCycle', true)} />
                <button type="button" className="btn btn-quiet" disabled={form.heatCycle === 'unknown'} onClick={() => handleChange({ target: { name: 'heatCycle', value: todayIso() } })}>{x.today}</button>
              </div>
              {fieldError('heatCycle')}
              <p className="help-text" id="help-heatCycle">{st.helpHeatCycle}</p>
              <label className="check">
                <input type="checkbox" checked={form.heatCycle === 'unknown'} onChange={(e) => handleChange({ target: { name: 'heatCycle', value: e.target.checked ? 'unknown' : '' } })} />
                <span>{st.heatCycleUnknown}</span>
              </label>
              {heatCycleOld && <p className="field-warning" role="status">{st.heatCycleOld}</p>}
            </div>
          )}
          {formRule.extra.lockout && choice('lockout', st.labelLockout, ['pass', 'fail', 'untested'].map((v) => [v, st.lockout[v]]), { required: true })}
          {lockoutFailed && <p className="field-warning" role="status">{st.lockoutFailed}</p>}
          {lockoutFailed && custom && !layout.some((f) => f.key === 'corrective') && field('corrective', st.labelDeficiency, { required: true, help: st.phDeficiency })}
          {formRule.extra.heatLog && choice('heatLog', st.labelHeatLog, yesNo, { required: true })}
          {formRule.extra.nsf && choice('nsf', st.labelNsf, yesNo)}
          {formRule.extra.labTest && field('labTest', st.labelLabTest, { type: 'date' })}
        </>
      )}
    </>
  )
  const basisFields = intervalOptions.length > 0 && (
    <>
      {pastLimit && <p className="field-warning" role="status">{pastLimit}</p>}
      <div className="field-group">
        <label htmlFor="intervalBasis">{st.basisLabel} <span className="req">*</span></label>
        <select id="intervalBasis" name="intervalBasis" value={form.intervalBasis} onChange={handleChange} required {...describe('intervalBasis', true)}>
          <option value="">—</option>
          {intervalOptions.map((k) => <option key={k} value={k} disabled={!basisFits(form.usState, form.machineType, k, interval)}>{st.basis[k]}</option>)}
        </select>
        {fieldError('intervalBasis')}
        <p className="help-text" id="help-intervalBasis">{st.helpBasis}</p>
      </div>
      {form.intervalBasis && form.intervalBasis !== 'rule' && field('intervalRef', st.labelBasisRef, { help: st.phBasisRef, maxLength: 120 })}
    </>
  )

  // The x in every state of the sign-in panel. Focus goes back to the button that opened it.
  const signInCloseButton = (
    <button
      type="button" className="signin-close" aria-label={t.menuClose}
      onClick={() => {
        accountRef.current?.querySelector('[aria-controls="signin-panel"][aria-expanded="true"]')?.focus()
        dismissSignIn()
      }}
    >×</button>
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
                <button type="button" className="nav-link" aria-expanded={panel === 'records'} onClick={() => { setPanel((p) => (p === 'records' ? null : 'records')); setMenuOpen(false) }}>{RECORDS_TEXT[lang].navRecords}</button>
              )}
              {[...(session ? [] : [['#how-it-works', t.navHow]]), ['#generator', t.navGen], ['#pricing', t.navPricing], ['#faq', t.navFaq]].map(([href, label]) => (
                <a key={href} className="nav-link" href={href} onClick={() => { setMenuOpen(false); setPanel(null) }}>{label}</a>
              ))}
            </nav>
            <HeaderMenu
              id="lang-list"
              className="lang-menu"
              buttonClass="lang-toggle"
              label={<span translate="no"><span className="flag">{FLAGS[lang]}</span>{lang.toUpperCase()}<span className="sr-only">, {t.language}</span></span>}
            >
              <div className="lang-switch" translate="no" role="group" aria-label={t.language}>
                {langs.map(([code, name]) => (
                  <button key={code} type="button" lang={code} onClick={() => { changeLang(code); setMenuOpen(false) }} aria-pressed={lang === code}>
                    <span className="flag">{FLAGS[code]}</span><span className="lang-code">{code.toUpperCase()}<span className="sr-only">, </span></span><span className="lang-name">{name}</span>
                  </button>
                ))}
              </div>
            </HeaderMenu>
            {supabase && (
              <div className="account" ref={accountRef}>
                {session ? (
                  <HeaderMenu
                    id="account-list"
                    className="account-menu"
                    buttonClass="account-toggle"
                    label={(
                      <>
                        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="10" cy="6.5" r="3.5" /><path d="M3 17.5c.6-3.6 3.4-5.5 7-5.5s6.4 1.9 7 5.5" /></g></svg>
                        {t.accountNav}
                      </>
                    )}
                  >
                    <p className="account-who">{t.signedInAs} <strong className="account-email" title={session.user.email}>{session.user.email}</strong></p>
                    <button type="button" className="account-item" onClick={() => { setPanel('account'); setMenuOpen(false) }}>{t.accountTitle}</button>
                    <button type="button" className="account-item" onClick={() => { setPanel(null); signOut() }}>{t.signOut}</button>
                  </HeaderMenu>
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
                        {signInCloseButton}
                      </div>
                    ) : saveState === 'expired' ? (
                      <div className="signin-sent">
                        <p className="save-error" role="alert">{t.linkExpired}</p>
                        {signInCloseButton}
                      </div>
                    ) : (
                      <form className="signin" onSubmit={handleAuth}>
                        <div className="signin-head">
                          <p className="signin-title">{authMode === 'signup' ? t.signUpTitle : t.signInTitle}</p>
                          {signInCloseButton}
                        </div>
                        {buying && <p className="help-text">{t.accountFirst}</p>}
                        {saveState === 'no-account' && <p className="save-error" role="alert">{t.noAccount}</p>}
                        {saveState === 'wrong-password' && <p className="save-error" role="alert">{t.wrongPassword}</p>}
                        {saveState === 'link-failed' && <p className="save-error" role="alert">{t.confirmFailed}</p>}
                        {saveState === 'exists' && <p className="save-error" role="alert">{t.accountExists}</p>}
                        {saveState === 'error' && <p className="save-error" role="alert">{t.saveError}</p>}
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
                        {authMode === 'signin' && (
                          <button type="button" className="btn btn-quiet" onClick={sendSignInLink} disabled={saveState === 'sending'}>{t.btnSendLink}</button>
                        )}
                        <button type="button" className="btn btn-quiet" onClick={signInGoogle} disabled={saveState === 'sending'}>{t.btnGoogle}</button>
                        <button type="button" className="link-btn" onClick={() => { setAuthMode(authMode === 'signup' ? 'signin' : 'signup'); setSaveState('idle') }}>
                          {authMode === 'signup' ? t.haveAccount : t.noAccountYet}
                        </button>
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

      {emailLink && (
        <div className="modal-back">
          <div className="modal modal-small" role="dialog" aria-modal="true" aria-labelledby="email-link-heading">
            <button type="button" className="modal-close" aria-label={t.menuClose} onClick={closeEmailLink}>×</button>
            <h2 id="email-link-heading">{t.signInTitle}</h2>
            {emailLink.state === 'failed' ? (
              <>
                <p className="save-error" role="alert">{t.linkExpired}</p>
                {!session && (
                  <button type="button" className="btn" onClick={() => {
                    closeEmailLink()
                    setAuthMode('signin')
                    setSaveState('idle')
                    setSignInOpen(true)
                    if (window.matchMedia(MENU_FOLDS).matches) setMenuOpen(true)
                  }}>{t.linkNew}</button>
                )}
              </>
            ) : (
              <>
                <p>{t.linkOpen}</p>
                <button type="button" className="btn" autoFocus onClick={openEmailLink} disabled={emailLink.state === 'sending'}>
                  {emailLink.state === 'sending' ? t.linkOpening : t.btnSignIn}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {supabase && session && panel && !emailLink && (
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
                <a href={DEMO_VIDEO_URL} className="hero-demo" target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M9.75 7.75v8.5l6.75-4.25z" fill="currentColor" /></svg>
                  <span>{t.heroCtaDemo}</span>
                </a>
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

        <section id="generator" className="generator" ref={generatorRef}>
          <div className="container">
            <h2>{t.genTitle}</h2>
            <p className="subtitle">{t.genSub}</p>
            {supabase && !session && (
              <p className="free-line">{x.freeStart} <button type="button" className="link-btn" onClick={() => openAuth('signup')}>{t.signUpTitle}</button></p>
            )}
            {session && used !== null && (
              <p className="free-line">{used < FREE_CERT_LIMIT ? x.freeLeft(FREE_CERT_LIMIT - used) : <>{t.freeLimitReached} <a href="#pricing">{t.seePricing}</a></>}</p>
            )}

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
                onFocus={(e) => {
                  const step = e.target.closest('[data-step]')?.dataset.step
                  if (step) countStep(step)
                  setActiveField(e.target.name || e.target.closest('[data-field]')?.dataset.field || '')
                }}
                onBlur={(e) => {
                  setActiveField('')
                  const { name } = e.target
                  if (name) setLeft((l) => (l.includes(name) ? l : [...l, name]))
                }}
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
                {cleared && (
                  <p className="draft-restored" role="status">{x.cleared} <button type="button" className="link-btn" onClick={undoClear}>{x.undo}</button></p>
                )}
                <form aria-label="Certificate generation form">
                  <div className="form-top">
                    <p className="help-text"><span className="req">*</span> {x.required}</p>
                    <p className="help-text">
                      {!custom && <>{x.askCustom} </>}
                      <button type="button" className="link-btn" onClick={() => handleChange({ target: { name: 'template', value: custom ? 'standard' : 'custom' } })}>{custom ? x.toStandard : x.toCustom}</button>
                    </p>
                  </div>

                  {custom ? (
                    <>
                      <Builder layout={layout} setLayout={setLayout} t={t} lang={lang} session={session} />
                      <fieldset className="form-section" data-step="custom">
                        <legend>{b.legendFill}</legend>
                        {!eu && stateFields}
                        {!eu && basisFields}
                        {businessField}
                        {layout.map((f) => <FieldInput key={f.key} f={f} form={form} onChange={handleChange} t={t} b={b} describe={describe} error={fieldError(f.key)} required={required.includes(f.key)} />)}
                        {dateField}
                        {techField}
                        {signatureField}
                      </fieldset>
                    </>
                  ) : (
                    <>
                      <fieldset className="form-section" data-step="client">
                        <legend>{t.legendClient}</legend>
                        <div className="field-pair">
                          {field('client', t.labelClient, { required: true, help: t.helpClient })}
                          {field('location', t.labelLocation, { required: true, help: t.helpLocation })}
                        </div>
                        {field('machine', t.labelMachine, { required: true, help: t.helpMachine })}
                        {!eu && stateFields}
                      </fieldset>

                      <fieldset className="form-section" data-step="dates">
                        <legend>{t.legendDates}</legend>
                        <div className="field-pair">
                          {dateField}
                          {field('nextdue', t.labelNext, { required: !eu, type: 'date', min: form.date || undefined, help: formRule && formRule.country === 'CA' ? st.helpNextCa : t.helpNext })}
                        </div>
                        {basisFields}
                      </fieldset>

                      <fieldset className="form-section" data-step="work">
                        <legend>{eu ? t.legendRecord : st.legendWork}</legend>
                        {eu ? (
                          <>
                            {choice('operation', t.labelOperation, [['clean', t.opClean], ['disinfect', t.opDisinfect], ['full', t.opFull]], { required: true, help: t.ruleNote })}
                            {field('sanitizer', t.labelSanitizer, { required: true, help: t.phSanitizer })}
                            <div className="field-pair">
                              {field('concentration', t.labelConcentration, { required: true, help: t.phConcentration })}
                              {field('contact', t.labelContact, { required: true, help: t.phContact })}
                            </div>
                            {field('temp', t.labelTemp, { required: true, help: t.phTemp })}
                            {choice('visual', t.labelVisual, [['ok', t.visOk], ['fail', t.visFail]], { required: true })}
                            {field('corrective', t.labelCorrective, { help: t.phCorrective })}
                            {field('parts', t.labelParts, { help: t.phParts })}
                          </>
                        ) : (
                          <>
                            <p className="help-text work-help" id="help-steps">{st.helpWork} <span className="req">*</span></p>
                            {fieldError('steps')}
                            <div className={`checks${errorText('steps') ? ' is-invalid' : ''}`} data-field="steps" role="group" aria-label={st.legendWork} aria-describedby={errorText('steps') ? 'err-steps' : 'help-steps'}>
                              {[...stepsFor(form.machineType), ['other', st.labelOtherStep]].map(([k, label]) => {
                                const steps = form.steps.split(',').filter(Boolean)
                                const on = steps.includes(k)
                                return (
                                  <label key={k} className="check">
                                    <input
                                      type="checkbox"
                                      checked={on}
                                      onChange={() => {
                                        handleChange({ target: { name: 'steps', value: (on ? steps.filter((y) => y !== k) : [...steps, k]).join(',') } })
                                        if (k === 'other' && !on) setTimeout(() => document.getElementById('stepsOther')?.focus(), 0)
                                      }}
                                    />
                                    <span>{label}</span>
                                  </label>
                                )
                              })}
                              {form.steps.split(',').includes('other') && (
                                <div className="check-other">
                                  {field('stepsOther', st.phOtherStep, { required: true, maxLength: 200 })}
                                </div>
                              )}
                            </div>
                            {field('sanitizer', st.labelSanitizerUs, { help: st.phSanitizerUs })}
                            <div className="field-pair">
                              {field('concentration', st.labelPpm, { help: st.phPpm })}
                              {field('contact', st.labelContactUs, { help: st.phContactUs })}
                            </div>
                            {choice('result', st.labelResult, [['ok', st.resultOk, lockoutFailed], ['deficient', st.resultDeficient]], { required: true })}
                            {(form.result === 'deficient' || lockoutFailed) && field('corrective', st.labelDeficiency, { required: lockoutFailed, help: st.phDeficiency })}
                            <details className="more-details" open={moreOpen || Boolean(form.temp || form.parts || form.photo)} onToggle={(e) => setMoreOpen(e.currentTarget.open)}>
                              <summary>{x.more}</summary>
                              {field('temp', t.labelTemp, { help: t.phTemp })}
                              {field('parts', t.labelParts, { help: t.phParts })}
                              {field('photo', t.labelPhoto, { help: t.phPhoto })}
                            </details>
                          </>
                        )}
                        <div className="field-group">
                          <label htmlFor="notes">{t.labelNotes} {mark(false)}</label>
                          <textarea id="notes" name="notes" rows="3" value={form.notes} onChange={handleChange} />
                        </div>
                      </fieldset>

                      <fieldset className="form-section" data-step="details">
                        <legend>{t.legendTech}</legend>
                        <div className="field-pair">
                          {businessField}
                          {techField}
                        </div>
                        {eu ? field('initials', t.labelInitials) : (
                          <div className="field-pair is-trio">
                            {field('techId', st.labelTechId, { help: st.phTechId })}
                            {field('initials', st.labelInitials, { maxLength: 4 })}
                            {field('phone', st.labelPhone, { type: 'tel', autoComplete: 'tel' })}
                          </div>
                        )}
                        {signatureField}
                      </fieldset>
                    </>
                  )}

                  <button type="button" className="btn form-next" onClick={() => { setPane('preview'); document.getElementById('generator')?.scrollIntoView({ behavior: 'smooth' }) }}>{t.btnToPreview}</button>
                </form>
              </div>

              <div className="gen-preview" id="pane-preview" role="tabpanel" aria-labelledby="tab-preview">
                <div className="save-box">
                  {!saved && (
                    <p className={`missing-note${missing.length || wrong.length ? '' : ' is-ready'}`} role="status">{!missing.length && wrong.length ? FORM_ERRORS[lang].fix(wrong.length) : t.missing(missing.length)}</p>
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
                  {session && saveState === 'confirm' && (
                    <div className="confirm-first" role="alert">
                      <p className="save-status">{t.confirmFirst}</p>
                      <p>{confirmMail === 'error' ? t.confirmFailed : confirmMail === 'sent' ? `${t.confirmSent} ${session.user.email}. ${t.confirmThen}` : t.confirmSending}</p>
                      <button type="button" className="link-btn" onClick={sendConfirmMail} disabled={confirmMail === 'sending'}>{t.confirmAgain}</button>
                    </div>
                  )}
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
                {planButton('founding', t.btnClaim, 'btn')}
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
                {planButton('monthly', t.btnTrial, 'btn btn-quiet')}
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
