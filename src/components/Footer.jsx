import { Link } from 'react-router'
import { FiArrowRight, FiFacebook, FiInstagram, FiTwitter, FiYoutube } from 'react-icons/fi'
import MarketFlag from './MarketFlag'
import { useMarket } from '../context/MarketContext'
import { SiAmericanexpress, SiBitcoin, SiEthereum, SiMastercard, SiSolana, SiStripe, SiVisa, SiXrp } from 'react-icons/si'

const footerGroups = [
  {
    title: 'Shop',
    links: [
      { label: 'Skincare', to: '/products?category=Skincare' },
      { label: 'Haircare', to: '/products?category=Haircare' },
      { label: 'Makeup', to: '/products?category=Makeup' },
      { label: 'Fragrance', to: '/products?category=Fragrance' },
      { label: 'All beauty', to: '/products' },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'Contact us', to: '/contact' },
      { label: 'Marketplace safety', to: '/marketplace-safety' },
      { label: 'Reviews policy', to: '/reviews-policy' },
      { label: 'How Glory works', to: '/about' },
      { label: 'Security', to: '/security' },
      { label: 'FAQs', to: '/faq' },
    ],
  },
  {
    title: 'Sell on Glory',
    links: [
      { label: 'Become a seller', to: '/register?type=seller' },
      { label: 'Seller resources', to: '/seller-resources' },
      { label: 'Seller agreement', to: '/seller-agreement' },
      { label: 'Pricing', to: '/seller-pricing' },
      { label: 'Paid promotion terms', to: '/paid-promotion-terms' },
      { label: 'Seller FAQs', to: '/seller-faq' },
    ],
  },
  {
    title: 'About',
    links: [
      { label: 'Our story', to: '/about' },
      { label: 'Community', to: '/community' },
      { label: 'Press', to: '/press' },
      { label: 'Careers', to: '/careers' },
      { label: 'Blog', to: '/blog' },
    ],
  },
]

const policyLinks = [
  { label: 'Privacy', to: '/privacy' },
  { label: 'Terms', to: '/terms' },
  { label: 'Cookies', to: '/cookies' },
  { label: 'Security', to: '/security' },
  { label: 'Accessibility', to: '/accessibility' },
  { label: 'Reviews policy', to: '/reviews-policy' },
]

const socials = [
  { Icon: FiInstagram, label: 'Glory community on Instagram', to: '/community' },
  { Icon: FiTwitter, label: 'Glory updates', to: '/press' },
  { Icon: FiYoutube, label: 'Glory beauty videos', to: '/blog' },
  { Icon: FiFacebook, label: 'Glory customer support', to: '/contact' },
]

const globalPaymentBadges = [
  { label: 'Stripe', Icon: SiStripe },
  { label: 'Visa', Icon: SiVisa },
  { label: 'Mastercard', Icon: SiMastercard },
  { label: 'American Express', Icon: SiAmericanexpress },
  { label: 'Bitcoin', Icon: SiBitcoin, className: 'is-bitcoin' },
  { label: 'Ethereum', Icon: SiEthereum, className: 'is-ethereum' },
  { label: 'Solana', Icon: SiSolana, className: 'is-solana' },
  { label: 'XRP', Icon: SiXrp, className: 'is-xrp' },
]

const Footer = () => {
  const { market } = useMarket()
  const paymentBadges = globalPaymentBadges

  return (
    <footer className='glory-footer-v2'>
    <div className='glory-footer-invite'>
      <div className='glory-footer-shell'>
        <div>
          <span>Stay close to the glow</span>
          <h2>Beauty worth coming back for.</h2>
        </div>
        <Link to='/community' className='glory-footer-invite-link'>
          Join the community
          <FiArrowRight size={17} aria-hidden='true' />
        </Link>
      </div>
    </div>

    <div className='glory-footer-main'>
      <div className='glory-footer-shell'>
        <div className='glory-footer-topline'>
          <div className='glory-footer-brand'>
            <Link to={`/${market.slug}`} className='glory-footer-wordmark' aria-label={`Glory ${market.name} home`}>GLORY.</Link>
            <p>A global beauty marketplace with local context. Discover independent sellers, ask thoughtful questions and arrange every purchase with care.</p>
            <div className='glory-footer-market'>
              <MarketFlag market={market} size={27} />
              <span>{market.name} marketplace<br />Prices in {market.currency} - {market.deliveryCopy}</span>
            </div>
          </div>

          <div className='glory-footer-links'>
            {footerGroups.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <h3>{group.title}</h3>
                <ul>
                  {group.links.map((link) => <li key={link.to}><Link to={link.to}>{link.label}</Link></li>)}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className='glory-footer-divider' />

        <div className='glory-footer-bottomline'>
          <div className='glory-footer-legal'>
            <span>© {new Date().getFullYear()} Glory.</span>
            {policyLinks.map((link) => <Link key={link.to} to={link.to}>{link.label}</Link>)}
            <button type='button' className='glory-footer-cookie-settings'
              onClick={() => window.dispatchEvent(new Event('glory:open-cookie-settings'))}>
              Manage cookies
            </button>
          </div>

          <div className='glory-footer-right'>
            <div className='glory-footer-payments' aria-label='Seller service payment and buyer payment options offered by independent sellers'>
              {paymentBadges.map(({ label, Icon, className = '' }) => (
                <Icon key={label} className={`glory-payment-icon ${className}`} title={label} aria-label={label} size={24} />
              ))}
            </div>
            <div className='glory-footer-socials'>
              {socials.map(({ Icon, label, to }) => (
                <Link key={label} to={to} aria-label={label}>
                  <Icon size={17} aria-hidden='true' />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
    </footer>
  )
}

export default Footer
