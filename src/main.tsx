import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
// Tailwind first: its reset lives in a cascade layer, so the coach's unlayered
// index.css still wins wherever both style the same element.
import './styles/tailwind.css'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
