import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import App from './App'
import './styles/phone-layout.css'
import './styles/home-contrast.css'
import './styles/commerce.css'
import './styles/editorial-split.css'
import { UserProvider } from './context/UserContext'
import { CartProvider } from './context/CartContext'

const pageRetryKey = 'glory:page-load-retry'
const pageRetryDelay = 60_000

window.addEventListener('vite:preloadError', (event) => {
  if (navigator.onLine === false) return

  try {
    const previousRetry = Number(sessionStorage.getItem(pageRetryKey))
    if (Date.now() - previousRetry < pageRetryDelay) return
    sessionStorage.setItem(pageRetryKey, String(Date.now()))
  } catch {
    // Let the error screen offer a manual retry if browser storage is unavailable.
    return
  }

  event.preventDefault()
  window.location.reload()
})

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) {
      return (
        <main className='glory-status-page'>
          <h1>We couldn’t load this page</h1>
          <p>Try loading the page again or return to the Glory homepage.</p>
          <button className='glory-btn' type='button' onClick={() => window.location.reload()}>Try again</button>
          <a href='/'>Back to Glory home</a>
        </main>
      )
    }
    return this.props.children
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'))
root.render(
  <ErrorBoundary>
    <UserProvider>
      <CartProvider>
        <App />
      </CartProvider>
    </UserProvider>
  </ErrorBoundary>
)
