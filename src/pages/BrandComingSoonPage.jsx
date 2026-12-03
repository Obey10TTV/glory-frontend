import { Link } from 'react-router'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import './BrandComingSoonPage.css'

export default function BrandComingSoonPage() {
  return (
    <div className='glory-page'>
      <Navbar />
      <main className='glory-brand-coming-soon'>
        <h1>Coming soon</h1>
        <p>This storefront isn’t open yet.</p>
        <Link to='/brands'>Back to brands</Link>
      </main>
      <Footer />
    </div>
  )
}
