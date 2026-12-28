import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { FiArrowRight, FiMapPin, FiSearch } from 'react-icons/fi'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { useFragranceCampaigns } from '../context/useHomepageCampaigns'
import SponsoredCampaignCard from '../components/SponsoredCampaignCard'
import { useMarket } from '../context/MarketContext'
import { loadMarketCatalogue } from '../utils/marketCatalogue'
import { getProductCardImageUrls } from '../utils/productImage'
import '../components/BrandTiles.css'
import './BeautyDirectoryPage.css'

// Publish only verified locations, with public business details and coordinates.
const locations = []

const distance = (origin, place) => {
  const toRadians = Math.PI / 180
  const latitude = (place.latitude - origin.latitude) * toRadians
  const longitude = (place.longitude - origin.longitude) * toRadians
  const square = Math.sin(latitude / 2) ** 2 + Math.cos(origin.latitude * toRadians)
    * Math.cos(place.latitude * toRadians) * Math.sin(longitude / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(square, 1)))
}

function HaircareDirectory({ market }) {
  const [city, setCity] = useState('')
  const [position, setPosition] = useState(null)
  const [error, setError] = useState('')
  const places = locations.filter(place => place.marketCode === market.code && place.verified && place.services.includes('Haircare'))
  const results = position
    ? places.map(place => ({ ...place, km: distance(position, place) })).sort((a, b) => a.km - b.km)
    : places.filter(place => place.city.toLowerCase().includes(city.trim().toLowerCase()))

  const locate = () => {
    setError('')
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setCity('')
      setPosition(coords)
    }, () => setError('Location unavailable. Search by city instead.'), { timeout: 10000 })
  }

  return (
    <>
      <header className='glory-directory-intro'>
        <div>
          <span>{market.name}</span>
          <h1>Haircare near you</h1>
          <p>Find salons and haircare stores partnered with Glory.</p>
        </div>
        <img src='/images/editorial/haircare-salon.webp' alt='Two stylists braiding and blow-drying hair in a salon' />
      </header>
      <div className='glory-directory-tools'>
        <label><FiSearch aria-hidden='true' /><input type='search' aria-label='Search by city' placeholder='Search by city' value={city}
          onChange={event => { setCity(event.target.value); setPosition(null); setError('') }} /></label>
        {places.length > 0 && navigator.geolocation && <button type='button' onClick={locate}><FiMapPin /> Use my location</button>}
      </div>
      {error && <p role='alert'>{error}</p>}
      <div className='glory-directory-results' aria-live='polite'>
        {results.length === 0 && <p>{places.length
          ? 'No partners found in this city. Try another city.'
          : 'There are no verified haircare partners in ' + market.name + ' yet.'}</p>}
        {results.map(place => (
          <article key={place.id}>
            <span>{place.owned ? 'Glory store' : 'Glory partner'}{position && ' · ' + place.km.toFixed(1) + ' km'}</span>
            <h2>{place.name}</h2>
            <p>{place.address}, {place.city}</p>
            <p>{place.services.join(' · ')}</p>
            <p>{place.hours}</p>
          </article>
        ))}
      </div>
      <div className='glory-directory-links'>
        <Link to='/products?category=Haircare'>Shop haircare products <FiArrowRight /></Link>
        <Link to='/contact'>Partner with Glory <FiArrowRight /></Link>
      </div>
    </>
  )
}

function FragranceDirectory({ market }) {
  const campaigns = useFragranceCampaigns(market.code).filter(item => item.placement === 'fragrance_featured' && item.listing.category === 'Fragrance')
  const [brands, setBrands] = useState(null)
  const [failed, setFailed] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    loadMarketCatalogue(market.code, controller.signal).then(products => {
      const designers = new Map()
      products.forEach(product => {
        const name = product.brand?.trim()
        if (product.category !== 'Fragrance' || !name) return
        const key = name.toLowerCase()
        if (!designers.has(key)) designers.set(key, { name, images: [] })
        const designer = designers.get(key)
        if (!designer.images.length) designer.images = getProductCardImageUrls(product)
      })
      setBrands([...designers.values()].sort((a, b) => a.name.localeCompare(b.name)))
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [market.code])

  const [limit, setLimit] = useState(12)
  const matches = brands?.filter(brand => brand.name.toLowerCase().includes(search.trim().toLowerCase()))
  return (
    <>
      <header className='glory-directory-intro'>
        <div>
          <span>{market.name}</span>
          <h1>Fragrance designers</h1>
          <p>Explore perfumes and body mists by brand.</p>
        </div>
        <img src='/images/editorial/fragrance-designers.webp' alt='Three glass perfume bottles and a white magnolia' />
      </header>
      {campaigns.length > 0 && (
        <section aria-labelledby='fragrance-sponsored-title' className='glory-fragrance-sponsored'>
          <h2 id='fragrance-sponsored-title'>Sponsored designers</h2>
          <div className='glory-brand-tiles glory-fragrance-track' role='group' aria-labelledby='fragrance-sponsored-title' tabIndex={0}>
            {campaigns.slice(0, 7).map(campaign => (
              <SponsoredCampaignCard key={campaign.id} campaign={campaign} featured />
            ))}
          </div>
        </section>
      )}
      <div className='glory-directory-tools'>
        {brands?.length > 4 && <label><FiSearch aria-hidden='true' /><input type='search' placeholder='Search designers' aria-label='Search designers' value={search} onChange={event => { setSearch(event.target.value); setLimit(12) }} /></label>}
        <Link to='/products?category=Fragrance'>Shop all fragrances <FiArrowRight /></Link>
      </div>
      {failed ? <p role='alert'>We couldn’t load the designers. Please try again shortly.</p>
        : !brands ? <p role='status'>Loading designers…</p>
          : !matches.length ? <p>{search ? 'No designers match your search.' : 'No fragrance designers in this marketplace yet.'}</p>
            : <div className='glory-designer-grid glory-brand-tiles'>
              {matches.slice(0, limit).map(({ name, images }) => (
                <Link key={name} to={'/products?' + new URLSearchParams({ category: 'Fragrance', brand: name })}>
                  <div className='glory-designer-photo glory-tile-photo'>
                    {images.length > 0 && <img alt='' src={images[0]} loading='lazy' onError={event => {
                      const image = event.currentTarget
                      const next = images[images.indexOf(image.getAttribute('src')) + 1]
                      if (next) image.src = next
                      else image.hidden = true
                    }} />}
                  </div>
                  <h2 className="glory-tile-label">{name} <FiArrowRight aria-hidden='true' /></h2>
                </Link>
              ))}
            </div>}
      {matches?.length > limit && (
        <button type='button' className='glory-designer-more' onClick={() => setLimit(current => current + 12)}>Load more</button>
      )}
    </>
  )
}

export default function BeautyDirectoryPage({ nearby = false }) {
  const { market } = useMarket()
  const Directory = nearby ? HaircareDirectory : FragranceDirectory
  return (
    <div className='glory-page'>
      <Navbar />
      <main className={'glory-directory' + (nearby ? ' is-haircare' : '')}>
        <Directory key={market.code} market={market} />
      </main>
      <Footer />
    </div>
  )
}
