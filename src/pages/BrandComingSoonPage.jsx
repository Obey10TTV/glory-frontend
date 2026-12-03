import { Link } from 'react-router'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

export default function BrandComingSoonPage() {
  return (
    <div className='glory-page'>
      <Navbar />
      <main className='glory-coming-page'>
        <h1>Coming soon</h1>
        <span>A Glory storefront will appear here once its campaign is live.</span>
        <div className='glory-coming-page-actions'>
          <Link to='/brands' className='glory-btn'>Back to Shop Brands</Link>
        </div>
      </main>
      <Footer />
    </div>
  )
}
