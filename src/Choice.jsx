import { useId } from 'react'

// Two or three answers as tap buttons (radio buttons underneath), instead of a dropdown.
// options: [value, text, disabled]. An optional answer can be tapped again to clear it.
export default function Choice({ name, value, options, onChange, label, required = false, help, error = '' }) {
  const id = useId()
  const described = [error && `err-${name}`, help && `help-${name}`].filter(Boolean).join(' ') || undefined
  const clear = (v) => () => { if (!required && v === value) onChange({ target: { name, value: '' } }) }
  return (
    <div className="field-group">
      <span className="label" id={id}>{label}</span>
      <div className="choices" role="radiogroup" aria-labelledby={id} aria-required={required || undefined} aria-invalid={error ? true : undefined} aria-describedby={described}>
        {options.map(([v, text, disabled]) => (
          <label key={v} className="choice">
            <input type="radio" name={name} value={v} checked={v === value} disabled={disabled} onChange={onChange} onClick={clear(v)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
      {error && <p className="field-error" id={`err-${name}`}>{error}</p>}
      {help && <p className="help-text" id={`help-${name}`}>{help}</p>}
    </div>
  )
}
