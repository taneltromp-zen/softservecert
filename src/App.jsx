import { useState, useEffect, useRef } from 'react'
import { translations } from './translations'

function Logo() {
  return (
    <img src="/logo.png" alt="SoftServeCert logo" width="36" height="36" style={{ borderRadius: 8 }} />
  )
}

function formatDate(isoDate, lang) {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-')
  if (lang === 'de') return `${d}.${m}.${y}`
  if (lang === 'en') return `${m}/${d}/${y}`
  return `${d}/${m}/${y}`
}

export default function App() {
  const [form, setForm] = useState({
    template: 'standard',
    operation: 'clean',
    business: '',
    client: '',
    location: '',
    machine: '',
    date: '',
    nextdue: '',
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

  const resolveLang = () => pathLang() || browserLang()

  const [lang, setLang] = useState(resolveLang)
  const t = translations[lang]
  const eu = lang !== 'en'
  const opLabel = { clean: t.opClean, disinfect: t.opDisinfect, full: t.opFull }[form.operation] || ''
  const visualLabel = form.visual === 'ok' ? t.visOk : form.visual === 'fail' ? t.visFail : ''

  useEffect(() => {
    if (pathLang()) return
    const detected = browserLang()
    if (detected !== 'en') {
      window.history.replaceState({}, '', `/${detected}`)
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
      const base = 'https://softservecert.vercel.app'
      canonical.setAttribute('href', lang === 'en' ? base + '/' : base + '/' + lang)
    }
  }, [lang, t])

  useEffect(() => {
    const onPop = () => setLang(resolveLang())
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
              <button type="button" onClick={() => changeLang('en')} aria-pressed={lang === 'en'} aria-label="English" title="English">🇺🇸</button>
              <button type="button" onClick={() => changeLang('es')} aria-pressed={lang === 'es'} aria-label="Español" title="Español">🇪🇸</button>
              <button type="button" onClick={() => changeLang('fr')} aria-pressed={lang === 'fr'} aria-label="Français" title="Français">🇫🇷</button>
              <button type="button" onClick={() => changeLang('de')} aria-pressed={lang === 'de'} aria-label="Deutsch" title="Deutsch">🇩🇪</button>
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
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>{t.colField}</th>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>{t.colPurpose}</th>
              </tr>
            </thead>
            <tbody>
              <tr><td style={{ padding: '8px 12px' }}>{t.rowCert}</td><td style={{ padding: '8px 12px' }}>{t.rowCertP}</td></tr>
              <tr><td style={{ padding: '8px 12px' }}>{t.rowWho}</td><td style={{ padding: '8px 12px' }}>{t.rowWhoP}</td></tr>
              <tr><td style={{ padding: '8px 12px' }}>{t.rowAsset}</td><td style={{ padding: '8px 12px' }}>{t.rowAssetP}</td></tr>
              <tr><td style={{ padding: '8px 12px' }}>{t.rowDates}</td><td style={{ padding: '8px 12px' }}>{t.rowDatesP}</td></tr>
              <tr><td style={{ padding: '8px 12px' }}>{t.rowQr}</td><td style={{ padding: '8px 12px' }}>{t.rowQrP}</td></tr>
              <tr><td style={{ padding: '8px 12px' }}>{t.rowChain}</td><td style={{ padding: '8px 12px' }}>{t.rowChainP}</td></tr>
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
                {eu ? (
                  <fieldset className="form-section">
                    <legend>{t.labelOperation}</legend>
                    <div className="field-group">
                      <label htmlFor="operation">{t.labelOperation} <span className="req">*</span></label>
                      <select id="operation" name="operation" value={form.operation} onChange={handleChange}>
                        <option value="clean">{t.opClean}</option>
                        <option value="disinfect">{t.opDisinfect}</option>
                        <option value="full">{t.opFull}</option>
                      </select>
                    </div>
                    <p className="help-text">{t.ruleNote}</p>
                  </fieldset>
                ) : (
                  <fieldset className="form-section">
                    <legend>{t.legendTemplate}</legend>
                    <div className="field-group">
                      <label htmlFor="template">{t.labelTemplate}</label>
                      <select id="template" name="template" value={form.template} onChange={handleChange}>
                        <option value="standard">{t.optStandard}</option>
                        <option value="detailed">{t.optDetailed}</option>
                        <option value="photo">{t.optPhoto}</option>
                      </select>
                    </div>
                  </fieldset>
                )}

                <fieldset className="form-section">
                  <legend>{t.legendService}</legend>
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
                  <legend>{t.legendDates}</legend>
                  <div className="field-group">
                    <label htmlFor="date">{t.labelDate} <span className="req">*</span></label>
                    <input type="date" id="date" name="date" value={form.date} onChange={handleChange} required />
                    <p className="help-text">{t.helpDate}</p>
                  </div>
                  <div className="field-group">
                    <label htmlFor="nextdue">{t.labelNext} {eu ? <span className="optional">{t.optional}</span> : <span className="req">*</span>}</label>
                    <input type="date" id="nextdue" name="nextdue" value={form.nextdue} onChange={handleChange} required={!eu} />
                    <p className="help-text">{t.helpNext}</p>
                  </div>
                </fieldset>

                {eu ? (
                  <fieldset className="form-section">
                    <legend>{t.legendRecord}</legend>
                    <div className="field-group">
                      <label htmlFor="sanitizer">{t.labelSanitizer} <span className="req">*</span></label>
                      <input type="text" id="sanitizer" name="sanitizer" value={form.sanitizer} onChange={handleChange} placeholder={t.phSanitizer} required />
                    </div>
                    <div className="field-group">
                      <label htmlFor="concentration">{t.labelConcentration} <span className="req">*</span></label>
                      <input type="text" id="concentration" name="concentration" value={form.concentration} onChange={handleChange} placeholder={t.phConcentration} required />
                    </div>
                    <div className="field-group">
                      <label htmlFor="contact">{t.labelContact} <span className="req">*</span></label>
                      <input type="text" id="contact" name="contact" value={form.contact} onChange={handleChange} placeholder={t.phContact} required />
                    </div>
                    <div className="field-group">
                      <label htmlFor="temp">{t.labelTemp} <span className="req">*</span></label>
                      <input type="text" id="temp" name="temp" value={form.temp} onChange={handleChange} placeholder={t.phTemp} required />
                    </div>
                    <div className="field-group">
                      <label htmlFor="visual">{t.labelVisual} <span className="req">*</span></label>
                      <select id="visual" name="visual" value={form.visual} onChange={handleChange} required>
                        <option value="">{t.optional}</option>
                        <option value="ok">{t.visOk}</option>
                        <option value="fail">{t.visFail}</option>
                      </select>
                    </div>
                    <div className="field-group">
                      <label htmlFor="initials">{t.labelInitials} <span className="optional">{t.optional}</span></label>
                      <input type="text" id="initials" name="initials" value={form.initials} onChange={handleChange} />
                    </div>
                    <div className="field-group">
                      <label htmlFor="corrective">{t.labelCorrective} <span className="optional">{t.optional}</span></label>
                      <input type="text" id="corrective" name="corrective" value={form.corrective} onChange={handleChange} placeholder={t.phCorrective} />
                    </div>
                    <div className="field-group">
                      <label htmlFor="parts">{t.labelParts} <span className="optional">{t.optional}</span></label>
                      <input type="text" id="parts" name="parts" value={form.parts} onChange={handleChange} placeholder={t.phParts} />
                    </div>
                  </fieldset>
                ) : showOptional && (
                  <fieldset className="form-section optional-section">
                    <legend>{t.legendOptional}</legend>
                    {form.template === 'detailed' && (
                      <>
                        <div className="field-group">
                          <label>{t.labelSanitizer} <span className="optional">{t.optional}</span></label>
                          <input type="text" name="sanitizer" value={form.sanitizer} onChange={handleChange} placeholder={t.phSanitizer} />
                        </div>
                        <div className="field-group">
                          <label>{t.labelTemp} <span className="optional">{t.optional}</span></label>
                          <input type="text" name="temp" value={form.temp} onChange={handleChange} placeholder={t.phTemp} />
                        </div>
                        <div className="field-group">
                          <label>{t.labelParts} <span className="optional">{t.optional}</span></label>
                          <input type="text" name="parts" value={form.parts} onChange={handleChange} placeholder={t.phParts} />
                        </div>
                      </>
                    )}
                    {form.template === 'photo' && (
                      <div className="field-group">
                        <label>{t.labelPhoto} <span className="optional">{t.optional}</span></label>
                        <input type="text" name="photo" value={form.photo} onChange={handleChange} placeholder={t.phPhoto} />
                      </div>
                    )}
                  </fieldset>
                )}

                <fieldset className="form-section">
                  <legend>{t.legendNotes}</legend>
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
                <h3>{t.certTitle}</h3>
                <p className="cert-sub">{t.certSub}</p>

                {eu ? (
                  <>
                    <div className="record-meta">
                      <div><span className="cert-label">{t.certIssued}</span> {form.business || '—'}</div>
                      <div><span className="cert-label">{t.certClient}</span> {form.client || '—'}</div>
                      <div><span className="cert-label">{t.certLocation}</span> {form.location || '—'}</div>
                    </div>
                    <table className="record-table">
                      <tbody>
                        <tr>
                          <th>{t.colWhat}</th>
                          <td>{[form.machine, opLabel].filter(Boolean).join(' — ') || '—'}</td>
                        </tr>
                        <tr>
                          <th>{t.colWhen}</th>
                          <td>{formatDate(form.date, lang) || '—'}</td>
                        </tr>
                        <tr>
                          <th>{t.colHow}</th>
                          <td>{[form.sanitizer, form.concentration, form.contact, form.temp].filter(Boolean).join(' · ') || '—'}</td>
                        </tr>
                        <tr>
                          <th>{t.colWho}</th>
                          <td>{[form.tech, form.initials].filter(Boolean).join(' · ') || '—'}</td>
                        </tr>
                        <tr>
                          <th>{t.colCheck}</th>
                          <td>{visualLabel || '—'}</td>
                        </tr>
                        {form.parts && <tr><th>{t.certParts}</th><td>{form.parts}</td></tr>}
                        {form.corrective && <tr><th>{t.labelCorrective}</th><td>{form.corrective}</td></tr>}
                        {form.nextdue && <tr><th>{t.certNext}</th><td>{formatDate(form.nextdue, lang)}</td></tr>}
                        {form.notes && <tr><th>{t.certNotes}</th><td>{form.notes}</td></tr>}
                      </tbody>
                    </table>
                    <p className="cert-basis">{t.certBasis}</p>
                  </>
                ) : (
                  <>
                    {form.business && <div className="cert-row"><span className="cert-label">{t.certIssued}</span> {form.business}</div>}
                    {form.client && <div className="cert-row"><span className="cert-label">{t.certClient}</span> {form.client}</div>}
                    {form.location && <div className="cert-row"><span className="cert-label">{t.certLocation}</span> {form.location}</div>}
                    {form.machine && <div className="cert-row"><span className="cert-label">{t.certMachine}</span> {form.machine}</div>}
                    {form.date && <div className="cert-row"><span className="cert-label">{t.certService}</span> {formatDate(form.date, lang)}</div>}
                    {form.nextdue && <div className="cert-row"><span className="cert-label">{t.certNext}</span> {formatDate(form.nextdue, lang)}</div>}
                    {form.tech && <div className="cert-row"><span className="cert-label">{t.certTech}</span> {form.tech}</div>}
                    {form.sanitizer && <div className="cert-row"><span className="cert-label">{t.certSanitizer}</span> {form.sanitizer}</div>}
                    {form.temp && <div className="cert-row"><span className="cert-label">{t.certTemp}</span> {form.temp}</div>}
                    {form.parts && <div className="cert-row"><span className="cert-label">{t.certParts}</span> {form.parts}</div>}
                    {form.photo && <div className="cert-row"><span className="cert-label">{t.certPhoto}</span> {form.photo}</div>}
                    {form.notes && <div className="cert-row" style={{ marginTop: 16 }}><span className="cert-label">{t.certNotes}</span><br />{form.notes}</div>}
                  </>
                )}

                <div className="qr-box">
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(verifyUrl)}`} alt={t.altQr} style={{ width: 160, height: 160 }} />
                  <p style={{ marginTop: 8, fontSize: '0.85rem', color: '#6b7280' }}>{t.qrText}<br />{t.qrSub}</p>
                  <div className="onchain-badge">
                    <span className="dot" />
                    {t.onchain}
                  </div>
                  <div className="tx-info">Tx: <a href={`https://basescan.org/tx/${tx.replace('...', '')}`} target="_blank" rel="noreferrer">{tx}</a></div>
                  <p style={{ marginTop: 10, fontSize: '0.75rem', color: '#6b7280' }}>{t.onchainNote}</p>
                </div>
              </div>
            </div>
          </div>
          <p style={{ textAlign: 'center', marginTop: 12, color: 'var(--muted)', fontSize: '0.9rem' }}>{t.demoNote}</p>
          <div style={{ textAlign: 'center', marginTop: 16, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn" onClick={() => window.print()} aria-label={t.btnPrint}>{t.btnPrint}</button>
            <button className="btn btn-secondary" onClick={() => alert(t.emailSoon)} aria-label={t.btnEmail}>{t.btnEmail}</button>
          </div>
        </div>
      </section>

      <section id="pricing">
        <div className="container">
          <h2>{t.priceTitle}</h2>
          <p className="subtitle">{t.priceSub}</p>
          <div className="pricing">
            <div className="price-card">
              <h3>{t.priceMonthly}</h3>
              <div className="price">$49 <span>{t.pricePer}</span></div>
              <ul className="features">
                <li>{t.featUnlimited}</li>
                <li>{t.featQr}</li>
                <li>{t.featOnchain}</li>
                <li>{t.featReminders}</li>
                <li>{t.featHistory}</li>
                <li>{t.featBranding}</li>
              </ul>
              <a href="#" className="btn">{t.btnTrial}</a>
            </div>
            <div className="price-card featured">
              <h3>{t.priceFounding}</h3>
              <div className="price">$29 <span>{t.pricePer}</span></div>
              <ul className="features">
                <li>{t.featAll}</li>
                <li>{t.featLocked}</li>
                <li>{t.featSupport}</li>
                <li>{t.featFirst}</li>
              </ul>
              <a href="#" className="btn">{t.btnClaim}</a>
            </div>
          </div>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-heading">
        <div className="container">
          <h2 id="faq-heading">{t.faqTitle}</h2>
          <div className="faq-list" style={{ maxWidth: 720, margin: '0 auto' }} role="region" aria-label={t.faqTitle}>
            <details className="faq-item">
              <summary aria-expanded="false">{t.faq1q}</summary>
              <div className="faq-content"><div><p>{t.faq1a}</p></div></div>
            </details>
            <details className="faq-item">
              <summary>{t.faq2q}</summary>
              <div className="faq-content"><div><p>{t.faq2a}</p></div></div>
            </details>
            <details className="faq-item">
              <summary>{t.faq3q}</summary>
              <div className="faq-content"><div><p>{t.faq3a}</p></div></div>
            </details>
            <details className="faq-item">
              <summary>{t.faq4q}</summary>
              <div className="faq-content"><div><p>{t.faq4a}</p></div></div>
            </details>
            <details className="faq-item">
              <summary>{t.faq5q}</summary>
              <div className="faq-content"><div><p>{t.faq5a}</p></div></div>
            </details>
            <details className="faq-item">
              <summary>{t.faq6q}</summary>
              <div className="faq-content"><div><p>{t.faq6a}</p></div></div>
            </details>
          </div>
        </div>
      </section>
      </main>

      <footer>
        <div className="container">
          {t.footer}
        </div>
      </footer>
    </>
  )
}