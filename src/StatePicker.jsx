import { useState, useRef, useId } from 'react'
import { REGIONS as STATES, stateName } from './stateRules'

// Type-to-filter state field (ARIA combobox with a listbox popup).
// Matches anywhere in the name ("york" finds New York) or the two-letter code ("NY").
export default function StatePicker({ name, value, onChange, label, listLabel, help, emptyText, required = false, error = '' }) {
  const [text, setText] = useState(null) // null = show the selected state's name
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listId = useId()
  const helpId = useId()
  const inputRef = useRef(null)

  const query = (text ?? '').trim().toLowerCase()
  const matches = !query
    ? STATES
    : STATES
        .filter(([code, name]) => name.toLowerCase().includes(query) || code.toLowerCase() === query)
        .sort((a, b) => {
          // Exact code, then names starting with the text, then the rest
          const score = ([code, name]) => (code.toLowerCase() === query ? 0 : name.toLowerCase().startsWith(query) ? 1 : 2)
          return score(a) - score(b)
        })

  const choose = (code) => {
    onChange(code)
    setText(null)
    setOpen(false)
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) { setOpen(true); setActive(0); return }
      setActive((i) => Math.min(i + 1, matches.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      if (open && matches[active]) {
        e.preventDefault()
        choose(matches[active][0])
      }
    } else if (e.key === 'Escape') {
      if (open) { e.preventDefault(); setOpen(false); setText(null) }
    }
  }

  const onBlur = () => {
    // Accept a typed exact name or code; otherwise go back to the chosen state.
    const exact = query && STATES.find(([code, name]) => name.toLowerCase() === query || code.toLowerCase() === query)
    if (exact) onChange(exact[0])
    else if (text === '') onChange('')
    setText(null)
    setOpen(false)
  }

  const shown = text ?? stateName(value)
  const activeId = open && matches[active] ? `${listId}-${matches[active][0]}` : undefined

  return (
    <div className="combo">
      <label htmlFor={`${listId}-input`}>{label}</label>
      <input
        ref={inputRef}
        id={`${listId}-input`}
        name={name}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={activeId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `err-${name} ${helpId}` : helpId}
        autoComplete="off"
        required={required}
        value={shown}
        onChange={(e) => { setText(e.target.value); setOpen(true); setActive(0) }}
        onFocus={(e) => { e.target.select(); setOpen(true); setActive(0) }}
        onClick={(e) => { if (!open) { e.target.select(); setOpen(true); setActive(0) } }}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      />
      {open && (
        <ul className="combo-list" id={listId} role="listbox" aria-label={listLabel}>
          {matches.length === 0 && <li className="combo-empty" role="presentation">{emptyText}</li>}
          {matches.map(([code, name], i) => (
            <li
              key={code}
              id={`${listId}-${code}`}
              role="option"
              aria-selected={code === value}
              className={`combo-option${i === active ? ' is-active' : ''}`}
              // mousedown, not click: runs before the input's blur closes the list
              onMouseDown={(e) => { e.preventDefault(); choose(code) }}
              onMouseEnter={() => setActive(i)}
            >
              <span>{name}</span>
              {code !== 'ZZ' && <span className="combo-code">{code}</span>}
            </li>
          ))}
        </ul>
      )}
      {error && <p className="field-error" id={`err-${name}`}>{error}</p>}
      <p className="help-text" id={helpId}>{help}</p>
    </div>
  )
}
