import { Link } from 'react-router'
import './HomeHero.css'

export default function HomeHero({ market }) {
  const art = market.code === 'CA' ? 'glory-opening-diptych' : 'glory-opening-' + market.slug

  return (
    <section className='glory-home-stage glory-opening-hero' aria-labelledby='glory-opening-title'>
      <picture>
        <source media='(max-width: 760px)' srcSet={'/images/home/' + art + '-mobile.webp'} />
        <img src={'/images/home/' + art + '.webp'} alt='' width='1672' height='941' fetchPriority='high' />
      </picture>
      <div className='glory-opening-copy'>
        <h1 id='glory-opening-title'>GLORY.</h1>
        <div className='glory-opening-actions'>
          <Link to='/brands'>Shop Brands</Link>
          <Link to='/sell-on-glory'>Start Selling</Link>
        </div>
      </div>
    </section>
  )
}
