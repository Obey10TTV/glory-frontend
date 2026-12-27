import { useEffect, useRef, useState } from 'react'
import { getAuthOptions } from '../api'

const GOOGLE_SCRIPT_ID = 'glory-google-identity'
const GOOGLE_SCRIPT_URL = 'https://accounts.google.com/gsi/client'
const buildClientId = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()

const loadGoogleIdentity = () => new Promise((resolve, reject) => {
  if (window.google?.accounts?.id) {
    resolve(window.google)
    return
  }

  const existing = document.getElementById(GOOGLE_SCRIPT_ID)
  if (existing) {
    existing.addEventListener('load', () => resolve(window.google), { once: true })
    existing.addEventListener('error', () => reject(new Error('Google sign-in could not load.')), { once: true })
    return
  }

  const script = document.createElement('script')
  script.id = GOOGLE_SCRIPT_ID
  script.src = GOOGLE_SCRIPT_URL
  script.async = true
  script.defer = true
  script.onload = () => resolve(window.google)
  script.onerror = () => reject(new Error('Google sign-in could not load.'))
  document.head.appendChild(script)
})

const GoogleSignInButton = ({
  onCredential,
  onError,
  disabled = false,
  text = 'continue_with'
}) => {
  const buttonRef = useRef(null)
  const credentialHandlerRef = useRef(onCredential)
  const errorHandlerRef = useRef(onError)
  const [ready, setReady] = useState(false)
  const [configuration, setConfiguration] = useState(() => (
    buildClientId
      ? { status: 'ready', clientId: buildClientId }
      : { status: 'loading', clientId: '' }
  ))

  credentialHandlerRef.current = onCredential
  errorHandlerRef.current = onError

  useEffect(() => {
    if (buildClientId) return undefined

    let active = true
    getAuthOptions()
      .then(({ data }) => {
        const clientId = String(data?.google?.clientId || '').trim()
        if (!active) return
        setConfiguration(clientId && data?.google?.enabled
          ? { status: 'ready', clientId }
          : { status: 'unavailable', clientId: '' })
      })
      .catch(() => {
        if (active) setConfiguration({ status: 'unavailable', clientId: '' })
      })

    return () => { active = false }
  }, [])

  useEffect(() => {
    const clientId = configuration.clientId
    if (configuration.status !== 'ready' || !clientId || !buttonRef.current) {
      return undefined
    }

    let active = true
    let observer
    setReady(false)

    loadGoogleIdentity()
      .then((google) => {
        if (!active || !buttonRef.current || !google?.accounts?.id) return

        google.accounts.id.initialize({
          client_id: clientId,
          auto_select: false,
          callback: (response) => {
            if (response?.credential) {
              credentialHandlerRef.current?.(response.credential)
            } else {
              errorHandlerRef.current?.('Google did not return a verified credential.')
            }
          }
        })

        const container = buttonRef.current
        let renderedWidth
        const render = () => {
          const width = Math.min(400, Math.floor(container.getBoundingClientRect().width))
          if (!active || !width || width === renderedWidth) return
          renderedWidth = width
          container.replaceChildren()
          google.accounts.id.renderButton(container, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            text,
            shape: 'pill',
            logo_alignment: 'left',
            width
          })
        }
        render()
        observer = new ResizeObserver(render)
        observer.observe(container)
        setReady(true)
      })
      .catch((error) => {
        if (active) {
          setConfiguration({ status: 'unavailable', clientId: '' })
          errorHandlerRef.current?.(error.message)
        }
      })

    return () => {
      active = false
      observer?.disconnect()
    }
  }, [configuration, text])

  if (configuration.status === 'unavailable') {
    return <p role="status">Google sign-in is unavailable. Use your email address instead.</p>
  }

  return (
    <div
      className={`glory-google-auth ${disabled ? 'is-disabled' : ''} ${ready ? 'is-ready' : ''}`}
      aria-busy={configuration.status === 'loading' || !ready}
      style={disabled ? { pointerEvents: 'none', opacity: 0.55 } : undefined}
    >
      <div ref={buttonRef} />
      {!ready && <span>{configuration.status === 'loading' ? 'Checking Google sign-in...' : 'Loading Google sign-in...'}</span>}
    </div>
  )
}

export default GoogleSignInButton
