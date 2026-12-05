import { Link } from 'react-router'
import { FiArrowRight } from 'react-icons/fi'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import { useUser } from '../context/UserContext'
import './CommunityPage.css'

const stories = [
  {
    title: 'Find your next favourite',
    copy: 'Discover what works for your hair, your skin and your routine. Tap the heart on anything you want to come back to.',
    image: '/images/home/uk-beauty-gallery/uk-haircare-texture.webp',
    alt: 'A woman applying hair oil with a dropper',
    width: 768,
    height: 1152,
    action: 'Browse beauty',
    to: '/products',
  },
  {
    title: 'Discover independent brands',
    copy: 'From everyday essentials to small-batch finds, see what independent beauty makers are bringing to Glory.',
    image: '/images/editorial/seller-studio.webp',
    alt: 'A beauty maker packing jars in her studio',
    width: 960,
    height: 720,
    action: 'Shop brands',
    to: '/brands',
  },
]

export default function CommunityPage() {
  const { user } = useUser()

  return (
    <div className='glory-page glory-community'>
      <Navbar />
      <main>
        <section className='glory-community-hero' aria-labelledby='community-title'>
          <div className='glory-community-intro'>
            <p className='glory-community-eyebrow'>Glory Community</p>
            <h1 id='community-title'>Beauty is better together.</h1>
            <p>For the products you recommend to a friend, the brands you’re glad you found, and the routines that feel like you.</p>
            <Link className='glory-community-primary' to={user ? '/wishlist' : '/register?type=buyer'}>
              {user ? 'See my favourites' : 'Create a free account'} <FiArrowRight aria-hidden='true' />
            </Link>
          </div>
          <img
            className='glory-community-hero-photo'
            src='/images/editorial/community-beauty-table.webp'
            srcSet='/images/editorial/community-beauty-table-small.webp 640w, /images/editorial/community-beauty-table.webp 1440w'
            sizes='(max-width: 760px) 100vw, 56vw'
            width='1440'
            height='960'
            alt='Three friends trying beauty products together at a studio table'
            fetchPriority='high'
          />
        </section>

        <section className='glory-community-stories' aria-labelledby='community-stories-title'>
          <h2 id='community-stories-title'>Explore the community</h2>
          <div className='glory-community-story-grid'>
            {stories.map(story => (
              <article key={story.to}>
                <img src={story.image} alt={story.alt} width={story.width} height={story.height} loading='lazy' />
                <h3>{story.title}</h3>
                <p>{story.copy}</p>
                <Link className='glory-community-text-link' to={story.to}>{story.action} <FiArrowRight aria-hidden='true' /></Link>
              </article>
            ))}
          </div>
        </section>

        <section className='glory-community-feedback' aria-labelledby='community-feedback-title'>
          <div>
            <h2 id='community-feedback-title'>What would you love to see on Glory?</h2>
            <p>Tell us about a brand we should know, a product you’re looking for, or something we can make better.</p>
          </div>
          <Link className='glory-community-text-link' to='/contact'>Send us an idea <FiArrowRight aria-hidden='true' /></Link>
        </section>
      </main>
      <Footer />
    </div>
  )
}
