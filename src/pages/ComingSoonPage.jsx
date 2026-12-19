import { Navigate, useNavigate, useParams } from 'react-router'
import { FiArrowLeft, FiArrowRight, FiGlobe } from 'react-icons/fi'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import MarketFlag from '../components/MarketFlag'
import { useMarket } from '../context/MarketContext'
import { getComingSoonMarket } from '../data/markets'

const ComingSoonPage = () => {
  const navigate = useNavigate()
  const { marketSlug } = useParams()
  const { nigeriaOpen } = useMarket()
  const destination = getComingSoonMarket(marketSlug)

  if (destination?.code === 'NG' && nigeriaOpen) return <Navigate to='/ng' replace />

  if (!destination) {
    return (
      <div className='glory-page'>
        <Navbar />
        <main className='glory-coming-page'>
          <FiGlobe size={30} aria-hidden='true' />
          <h1>That marketplace is not on our map yet.</h1>
          <button type='button' onClick={() => navigate('/')}><FiArrowLeft /> Back to Glory</button>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className='glory-page'>
      <Navbar />
      <main className='glory-coming-page'>
        <MarketFlag market={destination} size={64} className='glory-coming-page-flag' />
        <p>Glory worldwide</p>
        <h1>{destination.name} is coming to Glory.</h1>
        <span>{destination.code === 'NG'
          ? 'The Nigeria marketplace is in preparation. Local seller standards, billing, and customer support are part of the launch review.'
          : 'We are preparing local seller standards, pricing, payments and support before opening this marketplace.'}</span>
        <div className='glory-coming-page-actions'>
          <button type='button' className='is-primary' onClick={() => navigate(destination.code === 'NG' ? '/admin/regional-operations' : '/register')}>
            {destination.code === 'NG' ? 'Regional staff sign in' : 'Join Glory'} <FiArrowRight aria-hidden='true' />
          </button>
          <button type='button' onClick={() => navigate('/')}>
            <FiArrowLeft aria-hidden='true' /> Browse an open market
          </button>
        </div>
      </main>
      <Footer />
    </div>
  )
}

export default ComingSoonPage
