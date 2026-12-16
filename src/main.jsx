import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

const container = document.getElementById('root')

// Built pages arrive pre-rendered (scripts/prerender.mjs) in the language of their URL:
// hydrate that HTML instead of throwing it away. `npm run dev` serves an empty root.
if (container.firstElementChild) {
  ReactDOM.hydrateRoot(
    container,
    <React.StrictMode>
      <App initialLang={document.documentElement.lang} />
    </React.StrictMode>,
  )
} else {
  ReactDOM.createRoot(container).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
}
