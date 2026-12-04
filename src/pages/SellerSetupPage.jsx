import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { FiChevronDown } from 'react-icons/fi'
import { setupSellerAccount } from '../api'
import Footer from '../components/Footer'
import Message from '../components/Message'
import Navbar from '../components/Navbar'
import { useMarket } from '../context/MarketContext'
import { useUser } from '../context/UserContext'
import { ACTIVE_MARKETS } from '../data/markets'
import { advertisingBuilderPath, readAdvertisingSelection } from '../utils/advertising'
import './StorefrontBuilderPage.css'

export default function SellerSetupPage() {
  const navigate = useNavigate()
  const { user, login } = useUser()
  const { market } = useMarket()
  const [params] = useSearchParams()
  const campaign = readAdvertisingSelection(params)
  const destination = campaign || params.get('builder') === '1' ? advertisingBuilderPath(campaign) : '/seller'
  const [brandName, setBrandName] = useState('')
  const [marketCode, setMarketCode] = useState(campaign?.market || market.code)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  if (user.isSeller) return <Navigate to={destination} replace />

  const submit = async event => {
    event.preventDefault()
    if (saving || brandName.trim().length < 2) return
    setSaving(true)
    setError('')
    try {
      const { data } = await setupSellerAccount({ brandName: brandName.trim(), marketCode })
      login(data)
      navigate(destination, { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'We could not set up your seller profile. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className='glory-page'>
      <Navbar />
      <main className='glory-seller-setup'>
        <Link className='glory-storefront-builder-back' to='/account'>Back to your account</Link>
        <h1>Start selling on Glory</h1>
        <form className='glory-storefront-builder-form glory-seller-setup-form' onSubmit={submit}>
          <p>Set up a seller profile on the account you already use to shop. You can complete seller verification from your dashboard.</p>
          {error && <Message type='error' text={error} />}
          <label htmlFor='seller-setup-brand'>Brand name</label>
          <input id='seller-setup-brand' value={brandName} autoComplete='organization'
            minLength={2} maxLength={80} required onChange={event => setBrandName(event.target.value)} />
          <label htmlFor='seller-setup-market'>Marketplace</label>
          <div className='glory-seller-setup-market'>
            <select id='seller-setup-market' value={marketCode} onChange={event => setMarketCode(event.target.value)}>
              {Object.values(ACTIVE_MARKETS).map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
            <FiChevronDown size={16} aria-hidden='true' />
          </div>
          <button type='submit' className='glory-btn' disabled={saving || brandName.trim().length < 2}>
            {saving ? 'Setting up seller profile…' : 'Continue to seller setup'}
          </button>
        </form>
      </main>
      <Footer />
    </div>
  )
}
