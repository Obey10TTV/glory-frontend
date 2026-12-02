import { useEffect, useState } from 'react'
import { FiShield, FiSliders, FiX } from 'react-icons/fi'
import { analyticsConsentEvent } from './PageAnalytics'

const STORAGE_KEY = 'gloryCookieConsent'

const readSavedConsent = () => {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch (error) {
    return null
  }
}

const saveConsent = (value) => {
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch (error) {
    // The banner can disappear even if private browsing blocks localStorage.
  }
}

const CookieConsent = () => {
  const [saved, setSaved] = useState(readSavedConsent)
  const [expanded, setExpanded] = useState(false)
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false)
  const [marketingEnabled, setMarketingEnabled] = useState(false)

  useEffect(() => {
    const openSettings = () => {
      try {
        const preferences = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
        setAnalyticsEnabled(Boolean(preferences.analytics))
        setMarketingEnabled(Boolean(preferences.marketing))
      } catch (error) {
        setAnalyticsEnabled(false)
        setMarketingEnabled(false)
      }
      setExpanded(true)
      setSaved(null)
    }
    window.addEventListener('glory:open-cookie-settings', openSettings)
    return () => window.removeEventListener('glory:open-cookie-settings', openSettings)
  }, [])

  if (saved) return null

  const accept = (value) => {
    const analytics = value === 'all' || analyticsEnabled && value === 'custom'
    const payload = JSON.stringify({
      preference: value,
      analytics,
      marketing: value === 'all' ? true : marketingEnabled && value === 'custom',
      version: 1,
      savedAt: new Date().toISOString(),
    })
    saveConsent(payload)
    window.dispatchEvent(new CustomEvent(analyticsConsentEvent, { detail: analytics }))
    setSaved(payload)
  }

  return (
    <div className='glory-cookie-card' role='dialog' aria-live='polite' aria-label='Cookie preferences'>
      <button
        className='glory-cookie-close'
        type='button'
        aria-label='Close cookie preferences'
        onClick={() => accept('essential')}
      >
        <FiX size={16} />
      </button>

      <div className='glory-cookie-icon' aria-hidden='true'>
        <FiShield size={18} />
      </div>

      <div className='glory-cookie-copy'>
        <strong>Your privacy on Glory</strong>
        <p>
          We use essential storage for account security, marketplace messages and preferences. You can allow optional analytics to help us improve the marketplace experience.
        </p>
      </div>

      {expanded && (
        <div className='glory-cookie-settings'>
          <label>
            <span>
              <b>Essential</b>
              <small>Required for secure account sessions, safety reporting and marketplace messages.</small>
            </span>
            <input type='checkbox' checked readOnly />
          </label>
          <label>
            <span>
              <b>Marketing</b>
              <small>Allows campaign measurement and more relevant Glory promotions.</small>
            </span>
            <input
              type='checkbox'
              checked={marketingEnabled}
              onChange={(event) => setMarketingEnabled(event.target.checked)}
            />
          </label>
          <label>
            <span>
              <b>Analytics</b>
              <small>Helps us understand shopping journeys without selling personal data.</small>
            </span>
            <input
              type='checkbox'
              checked={analyticsEnabled}
              onChange={(event) => setAnalyticsEnabled(event.target.checked)}
            />
          </label>
        </div>
      )}

      <div className='glory-cookie-actions'>
        <button
          type='button'
          className='glory-cookie-secondary glory-cookie-settings-toggle'
          aria-label={expanded ? 'Hide cookie settings' : 'Open cookie settings'}
          onClick={() => setExpanded(!expanded)}
        >
          <FiSliders size={15} />
          <span>{expanded ? 'Hide' : 'Settings'}</span>
        </button>
        <button type='button' className='glory-cookie-secondary' onClick={() => accept('essential')}>
          Essential only
        </button>
        <button type='button' className='glory-cookie-primary' onClick={() => accept(expanded ? 'custom' : 'all')}>
          {expanded ? 'Save' : 'Accept all'}
        </button>
      </div>
    </div>
  )
}

export default CookieConsent
