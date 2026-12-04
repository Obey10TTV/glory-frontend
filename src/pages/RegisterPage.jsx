import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useUser } from '../context/UserContext'
import {
  authenticateWithGoogle,
  getMarketplaceConfig,
  linkGoogleAccount,
  registerUser,
  resendVerificationOtp,
  verifyEmailOtp,
  verifyLoginTwoFactor
} from '../api'
import Message from '../components/Message'
import SellerActivationNotice from '../components/SellerActivationNotice'
import { FiArrowLeft, FiArrowRight, FiCheck, FiEye, FiEyeOff, FiMail, FiPackage, FiRefreshCw, FiShield, FiShoppingBag } from 'react-icons/fi'
import GoogleSignInButton from '../components/GoogleSignInButton'
import { useMarket } from '../context/MarketContext'
import { getMarket } from '../data/markets'
import { advertisingBuilderPath, advertisingSelectionParams, readAdvertisingSelection, sellerSetupPath } from '../utils/advertising'
import './RegisterPage.css'

const passwordIsStrong = (value) => (
  value.length >= 10
  && /[a-z]/.test(value)
  && /[A-Z]/.test(value)
  && /\d/.test(value)
  && /[^A-Za-z0-9]/.test(value)
)

const RegisterPage = () => {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [searchParams] = useSearchParams()
  const { market: currentMarket } = useMarket()
  const advertisingSelection = readAdvertisingSelection(searchParams)
  const { login } = useUser()
  const [isDetailsStep, setIsDetailsStep] = useState(false)
  const stepHeadingRef = useRef(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [brandName, setBrandName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSeller, setIsSeller] = useState(() => searchParams.get('type') === 'seller')
  const market = isSeller && advertisingSelection?.market ? getMarket(advertisingSelection.market) : currentMarket
  const [activationConfig, setActivationConfig] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [pendingVerification, setPendingVerification] = useState(null)
  const [pendingGoogleLink, setPendingGoogleLink] = useState(null)
  const [googleCredential, setGoogleCredential] = useState('')
  const [linkPassword, setLinkPassword] = useState('')
  const [showLinkPassword, setShowLinkPassword] = useState(false)
  const [otp, setOtp] = useState('')

  useEffect(() => {
    if (!isSeller) return undefined
    let active = true
    getMarketplaceConfig(market.code)
      .then(({ data }) => { if (active) setActivationConfig(data) })
      .catch(() => { if (active) setActivationConfig(null) })
    return () => { active = false }
  }, [isSeller, market.code])

  const finishLogin = (data) => {
    login(data)
    const sellerDestination = advertisingSelection || state?.afterSignup === 'storefront-builder'
      ? advertisingBuilderPath(advertisingSelection)
      : '/seller'
    navigate(data.isSeller ? sellerDestination : '/welcome', { replace: true })
  }

  const handleAuthResponse = (data) => {
    if (data.requiresTwoFactor) {
      setPendingVerification({ type: '2fa', email: data.email })
      setPendingGoogleLink(null)
      setSuccess(data.message || 'Enter the verification code sent to your email.')
      return
    }

    finishLogin(data)
  }

  const handleGoogleCredential = async (credential) => {
    if (isSeller && brandName.trim().length < 2) {
      setError('Add your brand name before creating a seller account with Google.')
      return
    }
    setGoogleCredential(credential)
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const { data } = await authenticateWithGoogle({
        credential,
        isSeller,
        brandName: isSeller ? brandName.trim() : undefined,
        marketCode: market.code
      })
      handleAuthResponse(data)
    } catch (err) {
      const data = err.response?.data
      if (data?.requiresGoogleLink) {
        setPendingGoogleLink({ credential, email: data.email })
        setSuccess(data.message)
      } else {
        setError(data?.message || 'Google sign-up could not be completed.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLink = async (event) => {
    event.preventDefault()
    if (!pendingGoogleLink?.credential || !linkPassword) {
      setError('Enter the password for your existing Glory account.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { data } = await linkGoogleAccount({
        credential: pendingGoogleLink.credential,
        password: linkPassword
      })
      handleAuthResponse(data)
    } catch (err) {
      setError(err.response?.data?.message || 'Google account linking could not be completed.')
    } finally {
      setLoading(false)
    }
  }

  const selectAccountType = (seller) => {
    setIsSeller(seller)
    setError('')
  }

  const changeSignupStep = (details) => {
    setError('')
    setSuccess('')
    setIsDetailsStep(details)
    requestAnimationFrame(() => stepHeadingRef.current?.focus())
  }

  const handleNext = (event) => {
    event.preventDefault()
    if (isSeller && brandName.trim().length < 2) {
      setError('Enter a brand name with at least two characters.')
      return
    }
    changeSignupStep(true)
  }

  const handleSubmit = async (event) => {
    event?.preventDefault()

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (!passwordIsStrong(password)) {
      setError('Use at least 10 characters with uppercase, lowercase, a number and a special character')
      return
    }
    if (isSeller && brandName.trim().length < 2) {
      setError('Add your brand name before creating a seller account.')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const { data } = await registerUser({
        name,
        email,
        password,
        isSeller,
        brandName: isSeller ? brandName.trim() : undefined,
        marketCode: market.code
      })

      if (data.requiresEmailVerification) {
        setPendingVerification({ type: 'email', email: data.email, isSeller: data.isSeller })
        setSuccess(data.message || 'We sent a verification code to your email.')
        return
      }

      finishLogin(data)
    } catch (err) {
      const data = err.response?.data
      if (data?.requiresEmailVerification && data?.email) {
        setPendingVerification({ type: 'email', email: data.email, isSeller: data.isSeller })
      }
      setError(data?.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyEmail = async () => {
    if (!pendingVerification?.email) {
      setError('Start signup again so we know which email to verify.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = pendingVerification.type === '2fa'
        ? await verifyLoginTwoFactor({ email: pendingVerification.email, otp })
        : await verifyEmailOtp({ email: pendingVerification.email, otp })
      finishLogin(response.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed')
    } finally {
      setLoading(false)
    }
  }

  const handleResendVerification = async () => {
    if (!pendingVerification?.email) {
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      if (pendingVerification.type === '2fa') {
        if (!googleCredential) {
          throw new Error('Start Google sign-in again to request a new code.')
        }
        const { data } = await authenticateWithGoogle({
          credential: googleCredential,
          isSeller,
          brandName: isSeller ? brandName.trim() : undefined,
          marketCode: market.code
        })
        handleAuthResponse(data)
      } else {
        const { data } = await resendVerificationOtp({ email: pendingVerification.email })
        setSuccess(data.message || 'A new verification code has been sent.')
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not send a new code')
    } finally {
      setLoading(false)
    }
  }

  const verificationCodeValid = /^\d{6}$/.test(otp)
    || (pendingVerification?.type === '2fa' && /^[A-F0-9]{6}-[A-F0-9]{6}$/.test(otp))

  return (
    <main className='glory-auth-page glory-register-page' style={pageStyle}>
      <div className='glory-auth-card glory-register-card' style={cardStyle}>
        <div style={{ textAlign: 'center', marginBottom: '8px' }}>
          <Link to='/' className='glory-auth-wordmark'>
            GLORY.
          </Link>
        </div>
        <h1 style={subtitleStyle}>
          {pendingVerification
            ? 'Security check'
            : pendingGoogleLink
              ? 'Link your existing account'
              : isSeller ? 'Create your seller account' : 'Create your account'}
        </h1>

        {error && <Message type='error' text={error} />}
        {success && <Message type='success' text={success} />}

        {pendingVerification ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={verificationPanelStyle}>
              <FiShield size={24} style={{ color: '#111' }} />
              <div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#111' }}>
                  {pendingVerification.type === '2fa' ? 'Two-factor authentication' : 'Email OTP required'}
                </div>
                <div style={{ fontSize: '12px', color: '#777', lineHeight: '1.6', marginTop: '4px' }}>
                  Enter the 6-digit code sent to {pendingVerification.email}
                  {pendingVerification.type === '2fa'
                    ? ' or use one recovery code.'
                    : '. Your account opens only after this check.'}
                </div>
              </div>
            </div>

            <div className='glory-signup-field'>
              <label htmlFor='signup-code'>Verification code</label>
              <input
                type='text'
                id='signup-code'
                className='glory-signup-input glory-signup-code'
                inputMode={pendingVerification.type === '2fa' ? 'text' : 'numeric'}
                autoComplete='one-time-code'
                maxLength={pendingVerification.type === '2fa' ? 13 : 6}
                value={otp}
                onChange={event => setOtp(
                  pendingVerification.type === '2fa'
                    ? event.target.value.toUpperCase().replace(/[^A-F0-9-]/g, '').slice(0, 13)
                    : event.target.value.replace(/\D/g, '').slice(0, 6)
                )}
                placeholder={pendingVerification.type === '2fa' ? '000000 or XXXXXX-XXXXXX' : '000000'}
              />
            </div>

            <button
              onClick={handleVerifyEmail}
              disabled={loading || !verificationCodeValid}
              className='glory-btn'
              style={{ width: '100%', padding: '13px', fontSize: '13px', opacity: loading || !verificationCodeValid ? 0.7 : 1 }}
            >
              {loading ? 'Verifying...' : 'Verify and Continue'}
            </button>

            <button
              onClick={handleResendVerification}
              disabled={loading}
              style={textButtonStyle}
            >
              <FiRefreshCw size={14} />
              Send a new code
            </button>
          </div>
        ) : pendingGoogleLink ? (
          <form onSubmit={handleGoogleLink} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={verificationPanelStyle}>
              <FiShield size={24} style={{ color: '#111' }} />
              <div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#111' }}>
                  Protecting your existing account
                </div>
                <div style={{ fontSize: '12px', color: '#777', lineHeight: '1.6', marginTop: '4px' }}>
                  Google verified {pendingGoogleLink.email}. Enter your current Glory password once before we link it.
                </div>
              </div>
            </div>

            <PasswordField
              id='signup-link-password'
              label='Current Glory password'
              value={linkPassword}
              onChange={setLinkPassword}
              show={showLinkPassword}
              setShow={setShowLinkPassword}
              placeholder='Enter your existing password'
              autoComplete='current-password'
            />

            <button
              type='submit'
              disabled={loading || !linkPassword}
              className='glory-btn'
              style={{ width: '100%', padding: '13px', fontSize: '13px', opacity: loading || !linkPassword ? 0.7 : 1 }}
            >
              {loading ? 'Linking securely...' : 'Link Google and Continue'}
            </button>

            <button
              type='button'
              onClick={() => {
                setPendingGoogleLink(null)
                setLinkPassword('')
                setSuccess('')
              }}
              style={plainButtonStyle}
            >
              Use a different sign-up method
            </button>
          </form>
        ) : (
          <div className='glory-register-flow'>
            <ol className='glory-signup-steps' aria-label='Signup progress'>
              <li aria-current={!isDetailsStep ? 'step' : undefined} className={isDetailsStep ? 'is-complete' : undefined}>
                <span aria-hidden='true'>{isDetailsStep ? <FiCheck size={13} /> : '1'}</span> Account type
              </li>
              <li aria-current={isDetailsStep ? 'step' : undefined}>
                <span aria-hidden='true'>2</span> Your details
              </li>
            </ol>

            <form className='glory-register-form glory-signup-form' onSubmit={isDetailsStep ? handleSubmit : handleNext}>
              <h2 className='glory-signup-step-title' ref={stepHeadingRef} tabIndex={-1}>
                {isDetailsStep ? 'Your account details' : 'Choose your account type'}
              </h2>

              {!isDetailsStep ? (
                <>
                  <div className='glory-signup-account-types' role='group' aria-label='Account type'>
                    <AccountTypeButton
                      active={!isSeller}
                      icon={<FiShoppingBag size={20} />}
                      title='Shop'
                      text='Buy products'
                      onClick={() => selectAccountType(false)}
                    />
                    <AccountTypeButton
                      active={isSeller}
                      icon={<FiPackage size={20} />}
                      title='Sell'
                      text='Start my store'
                      onClick={() => selectAccountType(true)}
                    />
                  </div>

                  {isSeller && (
                    <div className='glory-signup-field'>
                      <label htmlFor='signup-brand'>Brand name</label>
                      <input
                        id='signup-brand'
                        name='organization'
                        className='glory-signup-input'
                        type='text'
                        value={brandName}
                        onChange={event => setBrandName(event.target.value)}
                        placeholder='e.g. Glow Lab Beauty'
                        autoComplete='organization'
                        aria-describedby='signup-brand-help'
                        required
                      />
                      <p id='signup-brand-help' className='glory-signup-help'>This is the name shoppers will see. You can edit it later.</p>
                    </div>
                  )}

                  <button className='glory-btn glory-register-submit glory-signup-submit' type='submit'>
                    Next <FiArrowRight aria-hidden='true' />
                  </button>

                  {isSeller && <div className='glory-signup-help'><SellerActivationNotice config={activationConfig} market={market} /></div>}
                </>
              ) : (
                <>
                  <div className='glory-signup-identity'>
                    <div className='glory-signup-field'>
                      <label htmlFor='signup-name'>Full name</label>
                      <input
                        id='signup-name'
                        name='name'
                        className='glory-signup-input'
                        type='text'
                        autoComplete='name'
                        value={name}
                        onChange={event => setName(event.target.value)}
                        placeholder='Your full name'
                        required
                      />
                    </div>

                    <div className='glory-signup-field'>
                      <label htmlFor='signup-email'>Email address</label>
                      <input
                        id='signup-email'
                        name='email'
                        className='glory-signup-input'
                        type='email'
                        autoComplete='email'
                        value={email}
                        onChange={event => setEmail(event.target.value)}
                        placeholder='you@example.com'
                        required
                      />
                    </div>
                  </div>

                  <PasswordField
                    id='signup-password'
                    label='Password'
                    value={password}
                    onChange={setPassword}
                    show={showPassword}
                    setShow={setShowPassword}
                    placeholder='Create a password'
                    autoComplete='new-password'
                    help='Use 10+ characters with uppercase, lowercase, a number and a special character.'
                  />
                  <PasswordField
                    id='signup-confirm-password'
                    label='Confirm password'
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    show={showConfirmPassword}
                    setShow={setShowConfirmPassword}
                    placeholder='Re-enter your password'
                    autoComplete='new-password'
                  />

                  <p className='glory-signup-help glory-signup-email-note'>
                    <FiMail size={15} aria-hidden='true' />
                    <span>We’ll email you a verification code. Read our <Link to='/privacy'>Privacy Policy</Link>.</span>
                  </p>

                  <div className='glory-signup-controls'>
                    <button className='glory-signup-back' type='button' disabled={loading} onClick={() => changeSignupStep(false)}>
                      <FiArrowLeft aria-hidden='true' /> Back
                    </button>
                    <button type='submit' disabled={loading} className='glory-btn glory-register-submit glory-signup-submit'>
                      {loading ? 'Creating account...' : 'Create Account'}
                    </button>
                  </div>
                </>
              )}
            </form>

            {isDetailsStep && (
              <>
                <Divider text='or' />
                <GoogleSignInButton
                  text='signup_with'
                  disabled={loading || (isSeller && brandName.trim().length < 2)}
                  onCredential={handleGoogleCredential}
                  onError={setError}
                />
              </>
            )}
          </div>
        )}

        <p className='glory-signup-footer'>
          Already have an account?{' '}
          <Link to={advertisingSelection ? `/login?${advertisingSelectionParams(advertisingSelection)}` : '/login'}
            state={isSeller ? { from: sellerSetupPath(advertisingSelection, state?.afterSignup === 'storefront-builder') } : undefined}>
            Sign in
          </Link>
        </p>
      </div>
    </main>
  )
}

const AccountTypeButton = ({ active, icon, title, text, onClick }) => (
  <button
    type='button'
    onClick={onClick}
    aria-pressed={active}
    className='glory-register-account-type'
  >
    <span className='glory-signup-account-icon' aria-hidden='true'>{icon}</span>
    <span>
      <strong>{title}</strong>
      <small>{text}</small>
    </span>
  </button>
)

const PasswordField = ({ id, label, value, onChange, show, setShow, placeholder, autoComplete, help }) => (
  <div className='glory-signup-field'>
    <label htmlFor={id}>{label}</label>
    <div className='glory-signup-password'>
      <input
        id={id}
        name={id}
        className='glory-signup-input'
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        aria-describedby={help ? id + '-help' : undefined}
        required
      />
      <button
        type='button'
        onClick={() => setShow(!show)}
        aria-controls={id}
        aria-label={(show ? 'Hide ' : 'Show ') + label.toLowerCase()}
      >
        {show ? <FiEyeOff size={16} aria-hidden='true' /> : <FiEye size={16} aria-hidden='true' />}
      </button>
    </div>
    {help && <p className='glory-signup-help' id={id + '-help'}>{help}</p>}
  </div>
)

const Divider = ({ text, extraStyle = {} }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '4px 0', ...extraStyle }}>
    <div style={{ flex: 1, height: '0.5px', background: '#eee' }} />
    <span style={{ fontSize: '12px', color: '#aaa' }}>{text}</span>
    <div style={{ flex: 1, height: '0.5px', background: '#eee' }} />
  </div>
)

const pageStyle = {
  minHeight: '100dvh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '40px 20px'
}

const cardStyle = {
  background: '#fff',
  borderRadius: '12px',
  padding: '32px clamp(20px, 5vw, 36px)',
  width: '100%',
  maxWidth: '440px',
  border: '1px solid #e8dfdb'
}

const subtitleStyle = {
  textAlign: 'center',
  fontFamily: 'inherit',
  fontSize: '20px',
  fontWeight: 700,
  color: '#24201e',
  margin: '0 0 20px'
}

const verificationPanelStyle = {
  background: '#fafaf9',
  borderRadius: '14px',
  padding: '16px',
  border: '0.5px solid #eee',
  display: 'flex',
  alignItems: 'flex-start',
  gap: '12px'
}

const textButtonStyle = {
  background: 'none',
  border: 'none',
  fontSize: '12px',
  color: '#555',
  cursor: 'pointer',
  textAlign: 'center',
  fontFamily: 'inherit',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  minHeight: '44px'
}

const plainButtonStyle = {
  background: 'none',
  border: 'none',
  fontSize: '12px',
  color: '#888',
  cursor: 'pointer',
  textAlign: 'center',
  fontFamily: 'inherit',
  minHeight: '44px'
}

export default RegisterPage
