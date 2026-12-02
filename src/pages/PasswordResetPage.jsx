import { useLayoutEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { requestPasswordReset, resetPassword } from '../api'
import Message from '../components/Message'
import './PasswordResetPage.css'

const resetTokenPattern = /^[a-f0-9]{24}\.[A-Za-z0-9_-]{43}$/

const PasswordResetPage = ({ confirming = false }) => {
  const location = useLocation()
  const [token, setToken] = useState(() => new URLSearchParams(location.hash.slice(1)).get('token') || '')
  const [email, setEmail] = useState(location.state?.email || '')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const validLink = resetTokenPattern.test(token)

  useLayoutEffect(() => {
    if (confirming && window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
  }, [confirming])

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (confirming && password !== confirmation) {
      setError('The passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const { data } = confirming
        ? await resetPassword({ token, password })
        : await requestPasswordReset({ email })
      setSuccess(data.message)
      if (confirming) {
        setToken('')
        setPassword('')
        setConfirmation('')
      }
    } catch (requestError) {
      const response = requestError.response?.data
      const validation = response?.errors?.[0]?.message
      setError(validation || response?.message || 'We couldn’t complete the request. Try again shortly.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className='glory-auth-page glory-password-reset'>
      <section className='glory-auth-card glory-password-reset-card' aria-labelledby='password-reset-title'>
        <Link className='glory-auth-wordmark glory-password-reset-logo' to='/'>GLORY.</Link>
        <h1 id='password-reset-title'>{confirming ? 'Set a new password' : 'Reset your password'}</h1>
        <Message type='error' text={error} />
        <Message type='success' text={success} />

        {confirming && !validLink && !success && (
          <Message type='error' text='This reset link is missing or invalid. Request a new link to continue.' />
        )}

        {!success && (!confirming || validLink) && (
          <form onSubmit={handleSubmit}>
            {confirming ? (
              <>
                <p id='reset-password-rules'>Use at least 10 characters, including uppercase and lowercase letters, a number and a special character.</p>
                <label>
                  New password
                  <input type={showPassword ? 'text' : 'password'} autoComplete='new-password' aria-describedby='reset-password-rules' minLength={10} maxLength={72} required value={password} onChange={event => setPassword(event.target.value)} />
                </label>
                <label>
                  Confirm new password
                  <input type={showPassword ? 'text' : 'password'} autoComplete='new-password' minLength={10} maxLength={72} required value={confirmation} onChange={event => setConfirmation(event.target.value)} />
                </label>
                <label className='glory-password-reset-show'>
                  <input type='checkbox' checked={showPassword} onChange={event => setShowPassword(event.target.checked)} />
                  Show passwords
                </label>
              </>
            ) : (
              <>
                <p>Enter the email address you use to sign in to Glory.</p>
                <label>
                  Email address
                  <input type='email' autoComplete='email' required value={email} onChange={event => setEmail(event.target.value)} />
                </label>
              </>
            )}
            <button type='submit' className='glory-btn' disabled={loading}>
              {loading ? 'Please wait…' : confirming ? 'Save new password' : 'Send reset link'}
            </button>
          </form>
        )}

        <div className='glory-password-reset-links'>
          <Link to='/login'>Back to sign in</Link>
          {confirming && !success && <Link to='/forgot-password'>Request a new link</Link>}
          {!confirming && success && <button type='button' onClick={() => setSuccess('')}>Try another email or resend</button>}
        </div>
      </section>
    </main>
  )
}

export default PasswordResetPage
