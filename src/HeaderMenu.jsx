import { useEffect, useRef, useState } from 'react'

// A header button that opens a small list under it. When the header folds into the Menu
// button, index.css hides the button and the list is simply part of that menu.
export default function HeaderMenu({ id, className, buttonClass, label, children }) {
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)
  const buttonRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div
      ref={boxRef}
      className={`header-menu ${className}${open ? ' is-open' : ''}`}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
    >
      <button ref={buttonRef} type="button" className={`header-menu-toggle ${buttonClass}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        {label}
        <svg className="chevron" viewBox="0 0 12 8" width="10" height="7" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <div
        id={id}
        className="header-menu-list"
        onClick={(e) => {
          if (!open || !e.target.closest('button')) return
          setOpen(false)
          buttonRef.current?.focus()
        }}
      >
        {children}
      </div>
    </div>
  )
}
