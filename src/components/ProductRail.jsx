import { useEffect, useId, useRef, useState } from 'react'
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi'
import ProductCard from './ProductCard'
import SponsoredCampaignCard from './SponsoredCampaignCard'

const emptyRail = []

export default function ProductRail({ label, renderProduct, products = emptyRail, campaigns = emptyRail }) {
  const sponsored = campaigns.length > 0
  const trackRef = useRef(null)
  const trackId = useId()
  const [edges, setEdges] = useState({ previous: false, next: false })

  useEffect(() => {
    const track = trackRef.current
    const updateEdges = () => setEdges({
      previous: track.scrollLeft > 2,
      next: track.scrollLeft + track.clientWidth < track.scrollWidth - 2,
    })
    const resize = new ResizeObserver(updateEdges)
    resize.observe(track)
    Array.from(track.children).forEach(card => resize.observe(card))
    track.addEventListener('scroll', updateEdges, { passive: true })
    updateEdges()
    return () => {
      resize.disconnect()
      track.removeEventListener('scroll', updateEdges)
    }
  }, [products, campaigns])

  const move = (direction) => {
    const track = trackRef.current
    const [first, second] = track.children
    const step = second ? second.offsetLeft - first.offsetLeft : track.clientWidth
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollBy({ left: direction * step, behavior: reduceMotion ? 'instant' : 'smooth' })
  }

  return (
    <div className='glory-home-product-rail'>
      <div className={`glory-home-product-track${sponsored ? ' glory-sponsored-track' : ''}`} id={trackId} ref={trackRef} tabIndex={0} role='group' aria-label={label || (sponsored ? 'Scrollable sponsored promotions' : 'Scrollable products')}>
        {sponsored ? campaigns.map(campaign => <SponsoredCampaignCard key={campaign.id} campaign={campaign} featured />)
          : renderProduct ? products.map(renderProduct) : products.map(product => <ProductCard key={product._id} product={product} compact />)}
      </div>
      {(edges.previous || edges.next) && (
        <div className='glory-home-product-controls'>
          <button type='button' aria-label='Previous products' aria-controls={trackId} disabled={!edges.previous} onClick={() => move(-1)}>
            <FiArrowLeft size={19} aria-hidden='true' />
          </button>
          <button type='button' aria-label='Next products' aria-controls={trackId} disabled={!edges.next} onClick={() => move(1)}>
            <FiArrowRight size={19} aria-hidden='true' />
          </button>
        </div>
      )}
    </div>
  )
}
