import { useState, useEffect, useRef } from 'react'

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
              <a href="#how-it-works" aria-haspopup="true" aria-expanded="false">How it works</a>
              <div className="submenu" role="menu" aria-label="How it works submenu">
                <a href="#how-it-works" role="menuitem">Steps</a>
                <a href="#how-it-works" role="menuitem">Certificate fields</a>
              </div>
            </div>
            <div className="nav-item">
              <a href="#generator" aria-haspopup="true" aria-expanded="false">Generator</a>
              <div className="submenu" role="menu" aria-label="Generator submenu">
                <a href="#generator" role="menuitem">Create certificate</a>
                <a href="#generator" role="menuitem">Templates</a>
              </div>
            </div>
            <div className="nav-item">
              <a href="#pricing" aria-haspopup="true" aria-expanded="false">Pricing</a>
              <div className="submenu" role="menu" aria-label="Pricing submenu">
                <a href="#pricing" role="menuitem">Monthly</a>
                <a href="#pricing" role="menuitem">Founding member</a>
              </div>
            </div>
            <div className="nav-item">
              <a href="#faq" aria-haspopup="true" aria-expanded="false">FAQ</a>
              <div className="submenu" role="menu" aria-label="FAQ submenu">
                <a href="#faq" role="menuitem">What is it?</a>
                <a href="#faq" role="menuitem">Verification</a>
                <a href="#faq" role="menuitem">Pricing</a>
              </div>
            </div>
          </nav>
        </div>
      </header>

      <main>
      <section className="hero" aria-labelledby="hero-heading">
        <div className="container">
          <h1 id="hero-heading">Certificates of Service<br />for Soft-Serve Cleaners</h1>
          <p className="lead">Generate professional, sequential Certificates of Service with a public QR verification link. Keep clients on schedule and inspectors happy. Built for solo and small independent technicians.</p>
          <a href="#generator" className="btn" aria-label="Try the certificate generator">Try the Generator</a>
          <a href="#pricing" className="btn btn-secondary" aria-label="See pricing plans">See Pricing</a>
        </div>
      </section>

      <section id="how-it-works">
        <div className="container">
          <h2>How SoftServeCert Works</h2>
          <p className="subtitle">Three steps to a professional certificate of service for soft-serve machines.</p>
          <ol style={{ maxWidth: 720, margin: '0 auto 32px', lineHeight: 1.6 }}>
            <li><strong>Fill the form</strong> — Enter client, location, machine ID, service date, and next due date. Optional fields cover sanitizer, temperature, and parts.</li>
            <li><strong>Preview live</strong> — The certificate updates as you type so you see exactly what the client and inspector will receive.</li>
            <li><strong>Print or send</strong> — Print the certificate or email it. The QR code opens a public verification page.</li>
          </ol>
          <h3 style={{ fontSize: '1.15rem', marginBottom: 12 }}>What each certificate includes</h3>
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
          <h2>Generate a Certificate</h2>
          <p className="subtitle">Fill in the details. The certificate updates live so you can see exactly what the client and inspector will receive.</p>
          <div className="grid-2">
            <div className="card">
              <form aria-label="Certificate generation form">

                <div className="field-group">
                  <label htmlFor="template">Certificate Template</label>
                  <select id="template" name="template" value={form.template} onChange={handleChange}>
                    <option value="standard">Standard Sanitization</option>
                    <option value="detailed">Detailed (with sanitizer & parts)</option>
                    <option value="photo">With Photo Note</option>
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor="business">Your Business Name</label>
                  <input type="text" id="business" name="business" value={form.business} onChange={handleChange} required />
                </div>

                <div className="field-group">
                  <label htmlFor="client">Client Name</label>
                  <input type="text" id="client" name="client" value={form.client} onChange={handleChange} required />
                  <p className="help-text">Business or company name</p>
                </div>

                <div className="field-group">
                  <label htmlFor="location">Location</label>
                  <input type="text" id="location" name="location" value={form.location} onChange={handleChange} required />
                  <p className="help-text">Store, site, or specific location name</p>
                </div>

                <div className="field-group">
                  <label htmlFor="machine">Machine / Asset ID</label>
                  <input type="text" id="machine" name="machine" value={form.machine} onChange={handleChange} required />
                  <p className="help-text">Model and serial or internal asset number</p>
                </div>

                <div className="field-group">
                  <label htmlFor="date">Date of Service</label>
                  <input type="date" id="date" name="date" value={form.date} onChange={handleChange} required />
                  <p className="help-text">MM/DD/YYYY</p>
                </div>

                <div className="field-group">
                  <label htmlFor="nextdue">Next Due Date</label>
                  <input type="date" id="nextdue" name="nextdue" value={form.nextdue} onChange={handleChange} required />
                  <p className="help-text">MM/DD/YYYY — usually 21–28 days after service</p>
                </div>

                <div className="field-group">
                  <label htmlFor="tech">Technician Name</label>
                  <input type="text" id="tech" name="tech" value={form.tech} onChange={handleChange} required />
                </div>

                {showOptional && (
                  <div style={{ borderTop: '1px solid #2d3748', paddingTop: 16, marginTop: 8 }}>
                    <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginBottom: 12 }}>Optional fields for this template</p>
                    {form.template === 'detailed' && (
                      <>
                        <div className="field-group">
                          <label>Sanitizer Type <span className="optional">(optional)</span></label>
                          <input type="text" name="sanitizer" value={form.sanitizer} onChange={handleChange} placeholder="e.g. Quat 200 ppm" />
                        </div>
                        <div className="field-group">
                          <label>Temperature Check <span className="optional">(optional)</span></label>
                          <input type="text" name="temp" value={form.temp} onChange={handleChange} placeholder="e.g. 38°F" />
                        </div>
                        <div className="field-group">
                          <label>Parts Replaced <span className="optional">(optional)</span></label>
                          <input type="text" name="parts" value={form.parts} onChange={handleChange} placeholder="e.g. O-rings, scraper blade" />
                        </div>
                      </>
                    )}
                    {form.template === 'photo' && (
                      <div className="field-group">
                        <label>Photo Note <span className="optional">(optional)</span></label>
                        <input type="text" name="photo" value={form.photo} onChange={handleChange} placeholder="e.g. Photo attached of clean machine" />
                      </div>
                    )}
                  </div>
                )}

                <div className="field-group">
                  <label htmlFor="notes">Notes <span className="optional">(optional)</span></label>
                  <textarea id="notes" name="notes" rows="3" value={form.notes} onChange={handleChange} />
                </div>

                <button type="button" className="btn">Save and Update</button>
                <p className="help-text" style={{ marginTop: 12 }}>Changes appear immediately on the certificate preview.</p>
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
            <button className="btn" onClick={() => window.print()} aria-label="Print the certificate">Print Certificate</button>
            <button className="btn btn-secondary" onClick={() => alert('Email send would open here (e.g. client email + PDF attachment).')} aria-label="Send certificate by email">Send to Email</button>
          </div>
        </div>
      </section>

      <section id="pricing">
        <div className="container">
          <h2>Simple Pricing</h2>
          <p className="subtitle">Founding member pricing for the first 20 customers. Cancel anytime.</p>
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
              <a href="#" className="btn">Start Free Trial</a>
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
              <a href="#" className="btn">Claim Founding Spot</a>
            </div>
          </div>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-heading">
        <div className="container">
          <h2 id="faq-heading">Frequently Asked Questions</h2>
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