import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { FiArrowRight, FiCheck, FiShield, FiTrendingUp } from 'react-icons/fi'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { DocumentHeader } from '../components/DocumentHeader'
import Loader from '../components/Loader'
import SellerActivationNotice from '../components/SellerActivationNotice'
import { getMarketplaceConfig } from '../api'
import { useMarket } from '../context/MarketContext'
import { formatMinorCurrency } from '../utils/currency'

const SellerPricingPage = () => {
  const { market } = useMarket()
  const isNigeria = market.code === 'NG'
  const [config, setConfig] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    getMarketplaceConfig(market.code)
      .then(({ data }) => {
        if (active) setConfig(data)
      })
      .catch(() => {
        if (active) setError('Regional pricing is temporarily unavailable. Please try again shortly.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [market.code])

  const listingPromotions = useMemo(
    () => config?.promotionPlans?.filter(plan => plan.placement === 'homepage_featured') || [],
    [config]
  )
  const videoPromotions = useMemo(
    () => config?.promotionPlans?.filter(plan => plan.placement === 'homepage_video') || [],
    [config]
  )
  const renewalCopy = 'Paid plans renew monthly until cancelled from your secure billing portal.'

  return (
    <div className='glory-page glory-pricing-page'>
      <Navbar />
      <main>
        <DocumentHeader
          title={'Seller pricing'}
          intro={isNigeria ? 'Start listing in Nigeria with the free Starter plan.' : 'See the activation fee, catalogue plans and advertising prices for ' + market.name + '.'}
        />
        <section className='glory-pricing-overview glory-pricing-shell' aria-label='Seller activation'>
          <SellerActivationNotice config={config} market={market} />
          <Link to='/paid-promotion-terms'>Read the paid promotion terms</Link>
        </section>

        <section className='glory-pricing-plans' aria-labelledby='seller-plan-title'>
          <div className='glory-pricing-shell'>
            <div className='glory-pricing-heading'>
              <div>
                <h2 id='seller-plan-title'>Catalogue plans</h2>
              </div>
              <p>{isNigeria ? 'Up to five active listings after seller and product review. Advertising is optional and priced separately.' : renewalCopy + ' Secure Glory service payments are handled by Stripe.'}</p>
            </div>

            {loading && <div className='glory-pricing-state'><Loader /></div>}
            {!loading && error && (
              <div className='glory-pricing-state' role='status'>
                <p>{error}</p>
                <Link to='/contact'>Contact seller support <FiArrowRight aria-hidden='true' /></Link>
              </div>
            )}
            {!loading && config?.sellerPlans?.length > 0 && (
              <div className='glory-pricing-grid'>
                {config.sellerPlans.map((plan, index) => (
                  <article className={`glory-pricing-plan ${index === 1 ? 'is-featured' : ''}`} key={plan.code}>
                    <div className='glory-pricing-plan-topline'>
                      <span>{plan.label}</span>
                      {index === 1 && <small>Popular next step</small>}
                    </div>
                    <strong>
                      {plan.feeMinor === 0 ? 'No monthly fee' : formatMinorCurrency(plan.feeMinor, plan.currency, market.locale)}
                      {plan.feeMinor > 0 && <small> / month</small>}
                    </strong>
                    <p>{plan.description}</p>
                    <ul>
                      {plan.features.map(feature => (
                        <li key={feature}><FiCheck aria-hidden='true' /><span>{feature}</span></li>
                      ))}
                    </ul>
                    <Link to='/register?type=seller'>Choose {plan.label} <FiArrowRight aria-hidden='true' /></Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {!loading && config && (
          <section className='glory-pricing-visibility' aria-labelledby='visibility-title'>
            <div className='glory-pricing-shell'>
              <div className='glory-pricing-heading'>
                <div>
                  <h2 id='visibility-title'>Advertising</h2>
                </div>
                <p>Every paid placement is reviewed, market-specific and visibly labelled Sponsored. Paying never creates a verification badge.</p>
              </div>
              <div className='glory-promotion-price-groups'>
                <PromotionGroup icon={<FiTrendingUp />} title='Homepage listings' plans={listingPromotions} market={market} />
                <PromotionGroup icon={<FiTrendingUp />} title='Homepage hero' plans={config.promotionPlans?.filter(plan => plan.placement === 'homepage_hero') || []} market={market} />
                <PromotionGroup icon={<FiTrendingUp />} title='Fragrance designers' plans={config.promotionPlans?.filter(plan => plan.placement === 'fragrance_featured') || []} market={market} />
                <PromotionGroup icon={<FiShield />} title='Reviewed video campaigns' plans={videoPromotions} market={market} />
              </div>
            </div>
          </section>
        )}

        <section className='glory-pricing-principles'>
          <div className='glory-pricing-shell'>
            <article>
              <h2>What these prices cover</h2>
              <p>The prices shown here cover seller services. Any fees for product checkout will be disclosed before product payments become available.</p>
            </article>
            <article>
              <h2>Independent verification</h2>
              <p>Identity, product evidence and compliance checks remain independent of every plan and promotion purchase.</p>
            </article>
            <article>
              <h2>Starter plan</h2>
              <p>{isNigeria ? 'Starter has no activation fee or monthly fee in Nigeria.' : 'Starter has no monthly fee. Any one-time seller activation fee is separate.'}</p>
            </article>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

const PromotionGroup = ({ icon, title, plans, market }) => (
  <article className='glory-promotion-price-group'>
    <div className='glory-promotion-price-title'>{icon}<h3>{title}</h3></div>
    <div>
      {plans.map(plan => (
        <div className='glory-promotion-price-row' key={plan.code}>
          <span><strong>{plan.label}</strong><small>{plan.durationDays} days</small></span>
          <b>{formatMinorCurrency(plan.feeMinor, plan.currency, market.locale)}</b>
        </div>
      ))}
    </div>
    <Link to='/seller'>Manage campaigns <FiArrowRight aria-hidden='true' /></Link>
  </article>
)

export default SellerPricingPage
