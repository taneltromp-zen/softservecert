import { useState, useEffect, useRef } from 'react'

function Logo() {
  return (
    <img src="data:image/png;base64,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" alt="SoftServeCert" width="36" height="36" style={ borderRadius: 8 } />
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
        <div className="container">
          <div className="logo">
            <Logo />
            SoftServeCert
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="container">
          <h1>Certificates of Service<br />for Soft-Serve Cleaners</h1>
          <p className="lead">Generate professional, sequential Certificates of Service with a public QR verification link. Keep clients on schedule and inspectors happy. Built for solo and small independent technicians.</p>
          <a href="#generator" className="btn">Try the Generator</a>
          <a href="#pricing" className="btn btn-secondary">See Pricing</a>
        </div>
      </section>

      <section id="generator">
        <div className="container">
          <h2>Generate a Certificate</h2>
          <p className="subtitle">Fill in the details. The certificate updates live so you can see exactly what the client and inspector will receive.</p>
          <div className="grid-2">
            <div className="card">
              <form>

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
            <button className="btn" onClick={() => window.print()}>Print Certificate</button>
            <button className="btn btn-secondary" onClick={() => alert('Email send would open here (e.g. client email + PDF attachment).')}>Send to Email</button>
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

      <footer>
        <div className="container">
          SoftServeCert MVP Demo · Built for independent soft-serve sanitation technicians
        </div>
      </footer>
    </>
  )
}