import React, { startTransition } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { PHONE } from './lib/phone'
import './index.css'

const root = ReactDOM.createRoot(document.getElementById('root')!)
const app = (
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
// On phones the first render is a transition, so React builds the page in short slices instead of one long task that
// holds a slow CPU for most of a second; the same tree commits at once either way.
if (PHONE) startTransition(() => root.render(app))
else root.render(app)
