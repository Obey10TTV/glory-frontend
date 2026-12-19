import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FiArrowRight, FiChevronDown } from 'react-icons/fi'
import { getMarketplaceConfig } from '../api'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import { useMarket } from '../context/MarketContext'
import { useUser } from '../context/UserContext'
import { getMarket } from '../data/markets'
import { advertisingBuilderPath } from '../utils/advertising'
import { formatMinorCurrency } from '../utils/currency'
import './AdvertisePage.css'

const groups = [
  { placement: 'homepage_hero', label: 'Homepage hero carousel', copy: 'Run a reviewed image or video as a sponsored slide after the Glory opening image, with a card on Shop Brands.' },
  { placement: 'homepage_featured', label: 'Sponsored row', copy: 'Run a large storefront card in the homepage’s second section and on Shop Brands.' },
  { placement: 'homepage_video', label: 'Video in the sponsored row', copy: 'Show a storefront card on both pages and let shoppers watch your reviewed video on your storefront.' }
]

export default function AdvertisePage() {
  const { market: currentMarket, markets } = useMarket()
  const { user } = useUser()
  const [params, setParams] = useSearchParams()
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const requestedCode = params.get('market')
  const requestedMarket = markets.find(item => item.code === requestedCode) || currentMarket
  const market = user?.isSeller
    ? getMarket(user.sellerProfile?.marketCode)
    : requestedMarket
  const marketCode = market.code
  const isNigeria = marketCode === 'NG'
  const pricing = result?.marketCode === marketCode ? result : null
  const start = campaign => isNigeria ? '/seller/storefront-builder' : advertisingBuilderPath({ campaign, market: marketCode })

  useEffect(() => {
    let active = true
    getMarketplaceConfig(marketCode)
      .then(({ data }) => { if (active) setResult({ marketCode, data }) })
      .catch(() => { if (active) setResult({ marketCode, error: true }) })
    return () => { active = false }
  }, [marketCode, attempt])

  return (
    <div className='glory-page glory-advertise-page'>
      <Navbar />
      <main className='glory-advertise-main'>
        <header className='glory-editorial-split'>
          <div className='glory-editorial-copy'>
            <h1 className='glory-advertise-title'>Advertise on Glory</h1>
            <p>{isNigeria ? 'Paid campaigns are unavailable in Nigeria. You can build a storefront and submit listings on the free Starter plan.' : 'Give shoppers a direct route from the homepage and Shop Brands to your own Glory storefront.'}</p>
            <Link className='glory-editorial-action' to={start('choose')}>Build your storefront <FiArrowRight aria-hidden='true' /></Link>
          </div>
          <img className='glory-editorial-photo' src={isNigeria ? '/images/home/nigeria/seller.webp' : '/images/home/us-colour-panels-hero.webp'} alt='' width='1920' height='819' />
        </header>

        <section aria-labelledby='advertising-placements-title'>
          <div className='glory-advertise-placement-heading'>
            <div>
              <h2 id='advertising-placements-title'>{isNigeria ? 'Campaign availability' : 'Choose a placement'}</h2>
              {!isNigeria && <p>Prices are for one fixed-length campaign in your seller marketplace. Campaigns end automatically.</p>}
            </div>
            {user?.isSeller
              ? <span>{market.name} · {market.currency}</span>
              : <label>Marketplace
                <span className='glory-advertise-market-select'>
                  <select value={marketCode} onChange={event => setParams({ market: event.target.value }, { replace: true, state: { preserveScroll: true } })}>
                    {markets.map(item => <option key={item.code} value={item.code}>{item.name} · {item.currency}</option>)}
                  </select>
                  <FiChevronDown aria-hidden='true' size={17} />
                </span>
              </label>}
          </div>

          {!isNigeria && !pricing && <p role='status'>Loading campaign prices…</p>}
          {pricing?.error && <p role='alert'>Campaign prices could not be loaded. <button type='button' onClick={() => { setResult(null); setAttempt(value => value + 1) }}>Try again</button></p>}
          {!isNigeria && pricing?.data && !pricing.data.promotionBillingEnabled && <p role='status'>You can set up your storefront and prepare a campaign. Checkout is currently unavailable in {market.name}.</p>}
          {!isNigeria && <div className='glory-advertise-placement-grid'>
            {groups.map(group => (
              <article key={group.placement} className='glory-advertise-placement'>
                <h3>{group.label}</h3>
                <p>{group.copy}</p>
                <div className='glory-advertise-plans'>
                  {pricing?.data?.promotionPlans?.filter(plan => plan.placement === group.placement).map(plan => {
                    const fee = formatMinorCurrency(plan.feeMinor, plan.currency, market.locale)
                    return (
                      <Link key={plan.code} to={start(plan.code)} aria-label={`Choose ${plan.label} for ${plan.durationDays} days at ${fee}`}>
                        <span><strong>{fee}</strong><small className='glory-advertise-plan-duration'>{plan.tier} · {plan.durationDays} days</small></span>
                        <span>Choose <FiArrowRight aria-hidden='true' /></span>
                      </Link>
                    )
                  })}
                </div>
              </article>
            ))}
          </div>}
        </section>

        {!isNigeria && <section className='glory-advertise-steps' aria-labelledby='advertising-steps-title'>
          <h2 id='advertising-steps-title'>From signup to launch</h2>
          <ol>
            <li>Create a free seller account and save your storefront.</li>
            <li>Complete seller verification and any applicable activation fee. Get an in-stock product approved.</li>
            <li>Pick an available start date. Glory reviews hero and video creative before requesting a one-time payment.</li>
          </ol>
          <Link to='/paid-promotion-terms'>Read the advertising policy</Link>
        </section>}
      </main>
      <Footer />
    </div>
  )
}
