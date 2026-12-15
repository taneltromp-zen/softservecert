import { useState, useEffect, useRef } from 'react'
import { translations } from './translations'

function Logo() {
  return (
    <img src="/logo.png" alt="SoftServeCert logo" width="36" height="36" style={{ borderRadius: 8 }} />
  )
}

function formatUSDate(isoDate) {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-')
  return `${m}/${d}/${y}`
}

export default function App() {
  const [form, setForm] = useState({
    template: 'standard',
    business: 'CleanSwirl Sanitation',
    client: 'Sweet Scoops',
    location: 'Ice Cream Shop – Main St',
    machine: 'Taylor C709-12345',
    date: new Date().toISOString().split('T')[0],
    nextdue: new Date(Date.now() + 28 * 86400000).toISOString().split('T')[0],
    tech: 'Alex Rivera',
    notes: 'Full disassembly, brush clean, sanitizer cycle, O-rings inspected and lubricated. Machine returned to service.',
    sanitizer: '',
    temp: '',
    parts: '',
    photo: '',
  })

  const [certNum, setCertNum] = useState('SSC-2026-0042')
  const [tx, setTx] = useState('0x7a3f...c91e')
  const canvasRef = useRef(null)
  const [hasSignature, setHasSignature] = useState(false)

  useEffect(() => {
    const num = 'SSC-' + new Date().getFullYear() + '-' + String(Math.floor(Math.random() * 9000) + 1000)
    setCertNum(num)
    const mockTx = '0x' + Array.from({ length: 8 }, () => Math.floor(Math.random() * 16).toString(16)).join('') + '...' + Array.from({ length: 4 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
    setTx(mockTx)
  }, [])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const showOptional = form.template !== 'standard'

  const verifyUrl = typeof window !== 'undefined' ? `${window.location.origin}/verify?id=${certNum}` : ''

  const getLangFromPath = () => {
    if (typeof window === 'undefined') return 'en'
    const seg = window.location.pathname.split('/').filter(Boolean)[0]
    return ['es', 'fr', 'de'].includes(seg) ? seg : 'en'
  }

  const [lang, setLang] = useState(getLangFromPath)
  const t = translations[lang]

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
      const base = 'https://softservecert.vercel.app'
      canonical.setAttribute('href', lang === 'en' ? base + '/' : base + '/' + lang)
    }
  }, [lang, t])

  useEffect(() => {
    const onPop = () => setLang(getLangFromPath())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const changeLang = (code) => {
    setLang(code)
    const path = code === 'en' ? '/' : `/${code}`
    window.history.pushState({}, '', path)
    document.documentElement.lang = code === 'en' ? 'en' : code
  }

  return (
    <>
      <header>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="logo">
            <Logo />
            <span>SoftServeCert</span>
          </div>
          <nav className="nav" aria-label="Main navigation">
            <div className="nav-item">
              <a href="#how-it-works" aria-haspopup="true" aria-expanded="false">{t.navHow}</a>
              <div className="submenu" role="menu" aria-label="How it works submenu">
                <a href="#how-it-works" role="menuitem">{t.navHowSteps}</a>
                <a href="#how-it-works" role="menuitem">{t.navHowFields}</a>
              </div>
            </div>
            <div className="nav-item">
              <a href="#generator" aria-haspopup="true" aria-expanded="false">{t.navGen}</a>
              <div className="submenu" role="menu" aria-label="Generator submenu">
                <a href="#generator" role="menuitem">{t.navGenCreate}</a>
                <a href="#generator" role="menuitem">{t.navGenTemplates}</a>
              </div>
            </div>
            <div className="nav-item">
              <a href="#pricing" aria-haspopup="true" aria-expanded="false">{t.navPricing}</a>
              <div className="submenu" role="menu" aria-label="Pricing submenu">
                <a href="#pricing" role="menuitem">{t.navPricingMonthly}</a>
                <a href="#pricing" role="menuitem">{t.navPricingFounding}</a>
              </div>
            </div>
            <div className="nav-item">
              <a href="#faq" aria-haspopup="true" aria-expanded="false">{t.navFaq}</a>
              <div className="submenu" role="menu" aria-label="FAQ submenu">
                <a href="#faq" role="menuitem">{t.navFaqWhat}</a>
                <a href="#faq" role="menuitem">{t.navFaqVerify}</a>
                <a href="#faq" role="menuitem">{t.navFaqPrice}</a>
              </div>
            </div>
            <div className="lang-switch" role="group" aria-label="Language">
              <button type="button" onClick={() => changeLang('en')} aria-pressed={lang === 'en'}>EN</button>
              <button type="button" onClick={() => changeLang('es')} aria-pressed={lang === 'es'}>ES</button>
              <button type="button" onClick={() => changeLang('fr')} aria-pressed={lang === 'fr'}>FR</button>
              <button type="button" onClick={() => changeLang('de')} aria-pressed={lang === 'de'}>DE</button>
            </div>
          </nav>
        </div>
      </header>

      <main>
      <section className="hero" aria-labelledby="hero-heading">
        <div className="container">
          <h1 id="hero-heading">{t.heroTitle}</h1>
          <p className="lead">{t.heroLead}</p>
          <a href="#generator" className="btn" aria-label={t.heroCtaGen}>{t.heroCtaGen}</a>
          <a href="#pricing" className="btn btn-secondary" aria-label={t.heroCtaPrice}>{t.heroCtaPrice}</a>
        </div>
      </section>

      <section id="how-it-works">
        <div className="container">
          <h2>{t.howTitle}</h2>
          <p className="subtitle">{t.howSub}</p>
          <ol style={{ maxWidth: 720, margin: '0 auto 32px', lineHeight: 1.6 }}>
            <li>{t.howStep1}</li>
            <li>{t.howStep2}</li>
            <li>{t.howStep3}</li>
          </ol>
          <h3 style={{ fontSize: '1.15rem', marginBottom: 12 }}>{t.howFieldsTitle}</h3>
          <table style={{ width: '100%', maxWidth: 720, margin: '0 auto', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #2d3748' }}>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>Field</th>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>Purpose</th>
              </tr>
            </thead>
            <tbody>
              <tr><td style={{ padding: '8px 12px' }}>Certificate number</td><td style={{ padding: '8px 12px' }}>Sequential ID for tracking</td></tr>
              <tr><td style={{ padding: '8px 12px' }}>Business & client</td><td style={{ padding: '8px 12px' }}>Who performed and who received the service</td></tr>
              <tr><td style={{ padding: '8px 12px' }}>Machine / asset ID</td><td style={{ padding: '8px 12px' }}>Identifies the specific soft-serve unit</td></tr>
              <tr><td style={{ padding: '8px 12px' }}>Service & next due dates</td><td style={{ padding: '8px 12px' }}>Keeps the cleaning schedule clear</td></tr>
              <tr><td style={{ padding: '8px 12px' }}>QR verification</td><td style={{ padding: '8px 12px' }}>Public link for inspectors to confirm</td></tr>
              <tr><td style={{ padding: '8px 12px' }}>On-chain badge</td><td style={{ padding: '8px 12px' }}>Hash stored on Base for offline proof</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="generator">
        <div className="container">
          <h2>{t.genTitle}</h2>
          <p className="subtitle">{t.genSub}</p>
          <div className="grid-2">
            <div className="card">
              <form aria-label="Certificate generation form">
                <fieldset className="form-section">
                  <legend>Template</legend>
                  <div className="field-group">
                    <label htmlFor="template">{t.labelTemplate}</label>
                    <select id="template" name="template" value={form.template} onChange={handleChange}>
                      <option value="standard">{t.optStandard}</option>
                      <option value="detailed">{t.optDetailed}</option>
                      <option value="photo">{t.optPhoto}</option>
                    </select>
                  </div>
                </fieldset>

                <fieldset className="form-section">
                  <legend>Service details</legend>
                  <div className="field-group">
                    <label htmlFor="business">{t.labelBusiness} <span className="req">*</span></label>
                    <input type="text" id="business" name="business" value={form.business} onChange={handleChange} required />
                  </div>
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
                  <div className="field-group">
                    <label htmlFor="machine">{t.labelMachine} <span className="req">*</span></label>
                    <input type="text" id="machine" name="machine" value={form.machine} onChange={handleChange} required />
                    <p className="help-text">{t.helpMachine}</p>
                  </div>
                  <div className="field-group">
                    <label htmlFor="tech">{t.labelTech} <span className="req">*</span></label>
                    <input type="text" id="tech" name="tech" value={form.tech} onChange={handleChange} required />
                  </div>
                </fieldset>

                <fieldset className="form-section">
                  <legend>Dates</legend>
                  <div className="field-group">
                    <label htmlFor="date">{t.labelDate} <span className="req">*</span></label>
                    <input type="date" id="date" name="date" value={form.date} onChange={handleChange} required />
                    <p className="help-text">{t.helpDate}</p>
                  </div>
                  <div className="field-group">
                    <label htmlFor="nextdue">{t.labelNext} <span className="req">*</span></label>
                    <input type="date" id="nextdue" name="nextdue" value={form.nextdue} onChange={handleChange} required />
                    <p className="help-text">{t.helpNext}</p>
                  </div>
                </fieldset>

                {showOptional && (
                  <fieldset className="form-section optional-section">
                    <legend>Optional details</legend>
                    {form.template === 'detailed' && (
                      <>
                        <div className="field-group">
                          <label>Sanitizer Type <span className="optional">{t.optional}</span></label>
                          <input type="text" name="sanitizer" value={form.sanitizer} onChange={handleChange} placeholder="e.g. Quat 200 ppm" />
                        </div>
                        <div className="field-group">
                          <label>Temperature Check <span className="optional">{t.optional}</span></label>
                          <input type="text" name="temp" value={form.temp} onChange={handleChange} placeholder="e.g. 38°F" />
                        </div>
                        <div className="field-group">
                          <label>Parts Replaced <span className="optional">{t.optional}</span></label>
                          <input type="text" name="parts" value={form.parts} onChange={handleChange} placeholder="e.g. O-rings, scraper blade" />
                        </div>
                      </>
                    )}
                    {form.template === 'photo' && (
                      <div className="field-group">
                        <label>Photo Note <span className="optional">{t.optional}</span></label>
                        <input type="text" name="photo" value={form.photo} onChange={handleChange} placeholder="e.g. Photo attached of clean machine" />
                      </div>
                    )}
                  </fieldset>
                )}

                <fieldset className="form-section">
                  <legend>Notes</legend>
                  <div className="field-group">
                    <label htmlFor="notes">{t.labelNotes} <span className="optional">{t.optional}</span></label>
                    <textarea id="notes" name="notes" rows="3" value={form.notes} onChange={handleChange} />
                  </div>
                </fieldset>

                <button type="button" className="btn">{t.btnSave}</button>
                <p className="help-text" style={{ marginTop: 12 }}>{t.helpLive}</p>
              </form>
            </div>

            <div className="certificate-wrapper">
              <div className="certificate">
                <div className="cert-number">{certNum}</div>
                <h3>Certificate of Service</h3>
                <p className="cert-sub">Soft-Serve Machine Sanitization</p>

                <div className="cert-row"><span className="cert-label">Issued by:</span> {form.business}</div>
                <div className="cert-row"><span className="cert-label">Client:</span> {form.client}</div>
                <div className="cert-row"><span className="cert-label">Location:</span> {form.location}</div>
                <div className="cert-row"><span className="cert-label">Machine:</span> {form.machine}</div>
                <div className="cert-row"><span className="cert-label">Service Date:</span> {formatUSDate(form.date)}</div>
                <div className="cert-row"><span className="cert-label">Next Due:</span> {formatUSDate(form.nextdue)}</div>
                <div className="cert-row"><span className="cert-label">Technician:</span> {form.tech}</div>

                {form.sanitizer && <div className="cert-row"><span className="cert-label">Sanitizer:</span> {form.sanitizer}</div>}
                {form.temp && <div className="cert-row"><span className="cert-label">Temperature:</span> {form.temp}</div>}
                {form.parts && <div className="cert-row"><span className="cert-label">Parts Replaced:</span> {form.parts}</div>}
                {form.photo && <div className="cert-row"><span className="cert-label">Photo:</span> {form.photo}</div>}

                {form.notes && <div className="cert-row" style={{ marginTop: 16 }}><span className="cert-label">Notes:</span><br />{form.notes}</div>}

                <div className="qr-box">
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(verifyUrl)}`} alt="QR Code" style={{ width: 160, height: 160 }} />
                  <p style={{ marginTop: 8, fontSize: '0.85rem', color: '#6b7280' }}>Scan to verify this certificate<br />Opens public verification page</p>
                  <div className="onchain-badge">
                    <span className="dot" />
                    Verified on-chain (Base)
                  </div>
                  <div className="tx-info">Tx: <a href={`https://basescan.org/tx/${tx.replace('...', '')}`} target="_blank" rel="noreferrer">{tx}</a></div>
                  <p style={{ marginTop: 10, fontSize: '0.75rem', color: '#6b7280' }}>Hash stored on public blockchain.<br />Certificate remains verifiable even if this site is offline.</p>
                </div>
              </div>
            </div>
          </div>
          <p style={{ textAlign: 'center', marginTop: 12, color: 'var(--muted)', fontSize: '0.9rem' }}>Demo certificate — sequential numbering, public QR verification, and mock on-chain badge.</p>
          <div style={{ textAlign: 'center', marginTop: 16, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn" onClick={() => window.print()} aria-label={t.btnPrint}>{t.btnPrint}</button>
            <button className="btn btn-secondary" onClick={() => alert('Email send would open here.')} aria-label={t.btnEmail}>{t.btnEmail}</button>
          </div>
        </div>
      </section>

      <section id="pricing">
        <div className="container">
          <h2>{t.priceTitle}</h2>
          <p className="subtitle">{t.priceSub}</p>
          <div className="pricing">
            <div className="price-card">
              <h3>Monthly</h3>
              <div className="price">$49 <span>/mo</span></div>
              <ul className="features">
                <li>Unlimited certificates</li>
                <li>Public QR verification</li>
                <li>Verified on-chain badge (Base)</li>
                <li>Client reminder emails</li>
                <li>Certificate history</li>
                <li>Your logo & branding</li>
              </ul>
              <a href="#" className="btn">{t.btnTrial}</a>
            </div>
            <div className="price-card featured">
              <h3>Founding Member</h3>
              <div className="price">$29 <span>/mo</span></div>
              <ul className="features">
                <li>Everything in Monthly</li>
                <li>Locked-in price forever</li>
                <li>Priority support</li>
                <li>First 20 customers only</li>
              </ul>
              <a href="#" className="btn">{t.btnClaim}</a>
            </div>
          </div>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-heading">
        <div className="container">
          <h2 id="faq-heading">{t.faqTitle}</h2>
          <div className="faq-list" style={{ maxWidth: 720, margin: '0 auto' }} role="region" aria-label="Frequently asked questions">
            <details className="faq-item">
              <summary aria-expanded="false">What is SoftServeCert?</summary>
              <div className="faq-content"><div><p>SoftServeCert is a tool that lets soft-serve sanitation technicians generate professional Certificates of Service with sequential numbering, a public QR verification link, and an optional on-chain badge.</p></div></div>
            </details>
            <details className="faq-item">
              <summary>Who is SoftServeCert for?</summary>
              <div className="faq-content"><div><p>SoftServeCert is built for solo and small independent soft-serve machine cleaners who need professional certificates for clients and inspectors.</p></div></div>
            </details>
            <details className="faq-item">
              <summary>How does certificate verification work?</summary>
              <div className="faq-content"><div><p>Each certificate includes a QR code that opens a public verification page. An optional on-chain badge stores a hash on a public blockchain so the certificate remains verifiable even if the site is offline.</p></div></div>
            </details>
            <details className="faq-item">
              <summary>What is the typical service interval for soft-serve machines?</summary>
              <div className="faq-content"><div><p>Most soft-serve machines are cleaned and sanitized every 21 to 28 days. SoftServeCert records the service date and next due date on every certificate so clients and inspectors can see the schedule.</p></div></div>
            </details>
            <details className="faq-item">
              <summary>Does the certificate work if the website is offline?</summary>
              <div className="faq-content"><div><p>Yes. The optional on-chain badge stores a hash of the certificate on a public blockchain. Inspectors can verify the record even if SoftServeCert is temporarily unavailable.</p></div></div>
            </details>
            <details className="faq-item">
              <summary>How much does SoftServeCert cost?</summary>
              <div className="faq-content"><div><p>Founding members pay $29 per month. The regular monthly plan is $49. Both include unlimited certificates, QR verification, and the on-chain badge.</p></div></div>
            </details>
          </div>
        </div>
      </section>
      </main>

      <footer>
        <div className="container">
          SoftServeCert MVP Demo · Built for independent soft-serve sanitation technicians
        </div>
      </footer>
    </>
  )
}