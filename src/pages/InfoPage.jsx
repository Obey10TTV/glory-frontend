import { Link, Navigate } from 'react-router'
import { FiArrowRight, FiCheckCircle, FiMail } from 'react-icons/fi'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { DocumentHeader } from '../components/DocumentHeader'
import { infoPages } from '../data/infoPages'

const documentPages = new Set([
  'blog', 'careers', 'contact', 'faq', 'marketplace-safety',
  'paid-promotion-terms', 'press', 'reviews-policy', 'security', 'seller-agreement',
  'seller-faq', 'seller-resources',
])

const trustPages = new Set(['marketplace-safety', 'reviews-policy', 'seller-agreement', 'privacy', 'terms', 'cookies', 'security', 'accessibility'])
const sellerPages = new Set(['sell-on-glory', 'seller-resources', 'seller-faq', 'success-stories', 'affiliates', 'careers'])

const getEditorialArt = (slug) => {
  if (slug === 'paid-promotion-terms') return 'paid-visibility'
  if (trustPages.has(slug)) return 'trust-and-privacy'
  if (sellerPages.has(slug)) return 'seller-studio'
  return 'shopping-help'
}

const InfoPage = ({ slug }) => {
  const page = infoPages[slug]
  const isSellerLanding = slug === 'sell-on-glory'
  const pageGroup = String(page?.group || '').toLowerCase().replace(/\s+/g, '-')

  if (!page) {
    return <Navigate to='/' replace />
  }

  if (documentPages.has(slug)) return <MarketplaceDocument page={page} />

  return (
    <div className={`glory-page glory-info-page glory-info-v2 glory-info-group-${pageGroup} ${isSellerLanding ? 'glory-seller-landing' : ''}`}>
      <Navbar />

      <main>
        <section className='glory-info-hero-v2'>
          <div className='glory-info-shell glory-info-hero-layout'>
            <div className='glory-info-hero-content'>
              <span className='glory-info-eyebrow'>{page.eyebrow || page.group}</span>
              <h1>{page.title}</h1>
              <p>{page.intro}</p>
              <div className='glory-info-actions'>
                <InfoAction action={page.primaryAction} primary />
                <InfoAction action={page.secondaryAction} />
              </div>
            </div>
            <img
              className='glory-info-hero-art'
              src={`/images/editorial/${getEditorialArt(slug)}.webp`}
              alt=''
              width='960'
              height='720'
              fetchPriority='high'
            />
          </div>
        </section>

        {isSellerLanding && (
          <section className='glory-seller-proof' aria-label='Glory seller platform'>
            <div className='glory-info-shell'>
              {[
                ['Verified profiles', 'Trust starts with a reviewed seller identity.'],
                ['Reviewed products', 'Listings are checked before shoppers can buy.'],
                ['Local markets, global ambition', 'Regional pricing and standards with room to reach shoppers elsewhere.'],
              ].map(([title, text], index) => (
                <div key={title}>
                  <span>0{index + 1}</span>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </div>
              ))}
            </div>
          </section>
        )}

        {page.cards?.length > 0 && (
          <section className='glory-info-content-section'>
            <div className='glory-info-shell'>
              <div className='glory-info-section-heading'>
                <span>{page.group}</span>
                <h2>{isSellerLanding ? 'A storefront built for beauty.' : 'What you should know.'}</h2>
              </div>
              <div className='glory-info-card-grid-v2'>
              {page.cards.map((card, index) => (
                <article className='glory-info-card' key={card.title}>
                  <span className='glory-info-card-number'>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h2>{card.title}</h2>
                  <p>{card.text}</p>
                </article>
              ))}
              </div>
            </div>
          </section>
        )}

        {page.sections?.length > 0 && (
          <section className='glory-info-content-section glory-info-detail-band'>
            <div className='glory-info-shell glory-info-section-list-v2'>
              {page.sections.map((section, index) => (
                <article className='glory-info-section-v2' key={section.title}>
                  <div>
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <h2>{section.title}</h2>
                  </div>
                  <div className='glory-info-section-answer'>
                    {section.body && <p>{section.body}</p>}
                    {section.items?.length > 0 && (
                      <ul>
                        {section.items.map((item) => (
                          <li key={item}>
                            <FiCheckCircle size={17} aria-hidden='true' />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {section.links?.length > 0 && (
                      <div className='glory-info-section-links'>
                        {section.links.map(link => <Link key={link.to} to={link.to}>{link.label} <FiArrowRight size={14} aria-hidden='true' /></Link>)}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  )
}

const MarketplaceDocument = ({ page }) => {
  const sections = [
    ...(page.cards || []).map(({ title, text }) => ({ title, body: text })),
    ...(page.sections || []),
  ]
  const actions = [page.primaryAction, page.secondaryAction].filter(Boolean)

  return (
    <div className='glory-page glory-document'>
      <Navbar />
      <main>
        <DocumentHeader title={page.title} intro={page.intro} />
        <div className={'glory-document-shell glory-document-layout' + (sections.length > 3 ? ' has-contents' : '')}>
          {sections.length > 3 && (
            <nav className='glory-document-contents' aria-label='On this page'>
              <p>On this page</p>
              <ul>
                {sections.map(section => (
                  <li key={section.title}><a href={'#' + sectionId(section.title)}>{section.title}</a></li>
                ))}
              </ul>
            </nav>
          )}
          <div className='glory-document-body'>
            {sections.map(section => (
              <section key={section.title} id={sectionId(section.title)} className='glory-document-section'>
                <h2>{section.title}</h2>
                {section.body && <p>{section.body}</p>}
                {section.items?.length > 0 && <ul>{section.items.map(item => <li key={item}>{item}</li>)}</ul>}
                {section.links?.length > 0 && (
                  <ul className='glory-document-links'>
                    {section.links.map(link => <li key={link.href || link.to}><DocumentLink link={link} /></li>)}
                  </ul>
                )}
              </section>
            ))}
            {actions.length > 0 && (
              <div className='glory-document-section'>
                <h2>Related links</h2>
                <ul className='glory-document-links'>
                  {actions.map(link => <li key={link.href || link.to}><DocumentLink link={link} /></li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

const sectionId = title => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const DocumentLink = ({ link }) => link.href
  ? <a href={link.href}>{link.label}</a>
  : <Link to={link.to}>{link.label}</Link>

const InfoAction = ({ action, primary = false }) => {
  if (!action) return null

  const content = (
    <>
      {action.href && <FiMail size={17} />}
      {action.label}
      {!action.href && <FiArrowRight size={17} />}
    </>
  )

  const className = primary ? 'glory-info-action glory-info-action-primary' : 'glory-info-action'

  if (action.href) {
    return (
      <a className={className} href={action.href}>
        {content}
      </a>
    )
  }

  return (
    <Link className={className} to={action.to || '/'}>
      {content}
    </Link>
  )
}

export default InfoPage
