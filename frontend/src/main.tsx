import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

if (window.AndroidCast?.isTv?.()) {
  document.documentElement.classList.add('is-tv')
}

// PWA: service worker só no build de produção servido via http(s).
// No pacote Android (Capacitor) o shell já é local, então não registra.
if (
  import.meta.env.PROD &&
  'serviceWorker' in navigator &&
  window.location.protocol.startsWith('http') &&
  !window.AndroidCast
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Sem service worker o site continua funcionando normalmente.
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
