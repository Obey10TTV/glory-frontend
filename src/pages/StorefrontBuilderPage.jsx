import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FiArrowLeft, FiArrowUpRight } from 'react-icons/fi'
import { checkoutStorefront, verifyStorefront, getMarketplaceSellerStatus, getMySellerProducts, updateSellerProfile, uploadSellerBanner } from '../api'
import { formatMinorCurrency } from '../utils/currency'
import Footer from '../components/Footer'
import Message from '../components/Message'
import Navbar from '../components/Navbar'
import { useUser } from '../context/UserContext'
import { getMarket } from '../data/markets'
import { readAdvertisingSelection } from '../utils/advertising'
import StorefrontSections from '../components/StorefrontSections'
import { sectionStyle, sellerStorefrontPath, storefrontThemeClass, storefrontThemes, storefrontSections } from '../utils/sellerStorefront'
import './SellerStorefrontPage.css'
import './StorefrontBuilderPage.css'

const StorefrontBuilderPage = () => {
  const { user, login } = useUser()
  const [params, setParams] = useSearchParams()
  const reference = params.get('storefrontPayment')
  const advertisingSelection = readAdvertisingSelection(params)
  const profile = user.sellerProfile || {}
  const market = getMarket(profile.marketCode)
  const [name, setName] = useState(profile.storeName || profile.brandName || '')
  const [publish, setPublish] = useState(profile.storefrontPublished === true)
  const [theme, setTheme] = useState(profile.storefrontTheme || 'rose')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [listings, setListings] = useState([])
  const [listingsReady, setListingsReady] = useState(false)
  const [story, setStory] = useState(profile.storefrontStory || '')
  const [sections, setSections] = useState(profile.storefrontSections?.length ? profile.storefrontSections : Object.keys(storefrontSections))
  const [picks, setPicks] = useState(profile.storefrontPicks || [])
  const [categories, setCategories] = useState(profile.storefrontCategories || [])
  const [layouts, setLayouts] = useState(profile.storefrontLayouts || {})
  const [motion, setMotion] = useState(profile.storefrontMotion || {})
  const available = [...new Set(listings.map(item => item.category))]
  const rows = categories.map(category => ({
    category, items: listings.filter(item => item.category === category)
  })).filter(row => row.items.length)
  const listingCount = listings.length
  const featured = picks.map(id => listings.find(item => item._id === id)).filter(Boolean)
  const move = (index, step, list = sections, update = setSections) => {
    const next = [...list]
    next.splice(index + step, 0, ...next.splice(index, 1))
    update(next)
  }

  const design = (key, label) => (
    <details className="glory-design" key={key} name="store-design" open={key === 'hero'}>
      <summary>{label} <span>{layouts[key] || 'classic'}</span></summary>
      {key === 'hero' && imagePicker('hero', 'hero image', bannerUrl)}
      {key === 'story' && <>
        {imagePicker('story', 'story image', storyImageUrl)}
        <label htmlFor="storefront-story">Tell shoppers about your brand</label>
        <textarea id="storefront-story" maxLength={350} value={story} onChange={event => setStory(event.target.value)}
          placeholder="How did you start? What makes your products special?" aria-describedby="story-help" />
        <p id="story-help">{story.length}/350 · Leave out links and contact details.</p>
      </>}
      <div className={'glory-design-options ' + (key === 'hero' ? 'hero-options' : key === 'story' ? 'story-options' : 'product-options')} role="group" aria-label={label + ' layout'}>
        {['classic', 'editorial', 'bold'].map(option => (
          <button type="button" key={option} aria-pressed={(layouts[key] || 'classic') === option}
            onClick={() => setLayouts({ ...layouts, [key]: option })}>
            <span aria-hidden="true" className={'glory-design-sketch sketch-' + option} />
            {option}
          </button>
        ))}
      </div>
      <label>Motion
        <select value={motion[key] || 'none'} onChange={event => setMotion({ ...motion, [key]: event.target.value })}>
          <option value="none">None</option>
          <option value="fade">Fade in</option>
          <option value="rise">Rise gently</option>
        </select>
      </label>
      {(key !== 'story' || story.trim()) && <a href={key === 'hero' ? '#storefront-preview-title' : '#storefront-' + encodeURIComponent(key)}>See preview</a>}
    </details>
  )
  const [imageEnabled, setImageEnabled] = useState(null)
  const [billing, setBilling] = useState(null)
  const [term, setTerm] = useState(3)
  const [checking, setChecking] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [paymentMessage, setPaymentMessage] = useState(params.has('storefrontCancelled') ? 'Checkout cancelled. Your design is saved.' : '')
  const [images, setImages] = useState({})
  const readers = useRef({})
  const [reading, setReading] = useState({})
  useEffect(() => {
    const pending = readers.current
    return () => Object.values(pending).forEach(reader => reader.abort())
  }, [])

  const previewImage = (key, file) => {
    const reader = new FileReader()
    readers.current[key] = reader
    setReading(current => ({ ...current, [key]: true }))
    const finish = () => {
      delete readers.current[key]
      setReading(current => ({ ...current, [key]: false }))
    }
    const fail = () => {
      finish()
      setFeedback({ type: 'error', text: 'This photo could not be opened. Try another JPG, PNG or WebP.' })
    }
    reader.onerror = fail
    reader.onload = async () => {
      const image = new Image()
      image.src = reader.result
      try {
        await image.decode()
        if (readers.current[key] !== reader) return
        setImages(current => ({ ...current, [key]: { file, url: reader.result } }))
        finish()
      } catch {
        if (readers.current[key] === reader) fail()
      }
    }
    reader.readAsDataURL(file)
  }
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    let active = true
    getMySellerProducts()
      .then(({ data }) => {
        if (active && Array.isArray(data)) {
          setListingsReady(true)
          setListings(data.filter(listing => !listing.catalogueReferenceId && listing.approvalStatus === 'approved'
            && (listing.seller?._id || listing.seller) === user._id && listing.marketCode === market.code
            && listing.planVisibilityStatus !== 'paused'))
        }
      })
      .catch(() => {})
    return () => { active = false }
  }, [market.code, user._id])

  useEffect(() => {
    let active = true
    const refresh = async () => {
      setChecking(true)
      try {
        if (reference) {
          await verifyStorefront(reference)
          if (!active) return
          setPaymentMessage('Payment confirmed. Choose Publish and save to make your storefront visible.')
        }
        const { data } = await getMarketplaceSellerStatus()
        if (!active) return
        setBilling(data.storefront)
        setImageEnabled(data.storefrontImageEnabled === true)
        if (reference) {
          const next = new URLSearchParams(params)
          next.delete('storefrontPayment')
          next.delete('reference')
          next.delete('trxref')
          setParams(next, { replace: true })
        }
      } catch (err) {
        if (active) setPaymentMessage(err.response?.data?.message || 'Could not check your storefront. Try again.')
      } finally {
        if (active) setChecking(false)
      }
    }
    refresh()
    return () => { active = false }
  }, [market.code, reference, attempt])

  const imagePicker = (key, label, url) => (
    <div className="glory-storefront-image-upload">
      <label>
        <span>{url ? 'Replace' : 'Upload'} {label}</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading || reading[key]}
          onChange={event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            if (file.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
              setFeedback({ type: 'error', text: 'Choose a JPG, PNG or WebP up to 5 MB.' })
              return
            }
            setFeedback(null)
            previewImage(key, file)
          }} />
      </label>
      <p>{key === 'hero' ? '16:10' : '4:3'} · JPG, PNG or WebP up to 5 MB.</p>
      {imageEnabled && <p>Save storefront to upload your photos.</p>}
      {!imageEnabled && <p>Preview only. Select your photo again after checkout to save it.</p>}
      {reading[key] && <p role='status'>Opening photo…</p>}
      {url && <button type="button" disabled={reading[key]} onClick={() => setImages(current => ({ ...current, [key]: null }))}>Remove {label}</button>}
    </div>
  )

  const saveStorefront = async (event, buying = false) => {
    event.preventDefault()
    const storeName = name.trim()
    if (storeName.length < 2) {
      setFeedback({ type: 'error', text: 'Enter a store name with at least two characters.' })
      return
    }

    setSaving(true)
    setFeedback(null)
    try {
      const media = {}
      for (const [key, field, scope] of [['hero', 'storefrontImage', 'storefront'], ['story', 'storefrontStoryImage', 'storefront_story']]) {
        if (images[key] === null) media[field] = null
        if (images[key] && imageEnabled) {
          setUploading(true)
          const form = new FormData()
          form.append('media', images[key].file)
          media[field] = (await uploadSellerBanner(scope, form)).data
        }
      }
      const { data } = await updateSellerProfile({
        storeName, storefrontTheme: theme, storefrontPublished: Boolean(publish && billing?.active),
        storefrontLayouts: layouts, storefrontMotion: motion,
        storefrontSections: sections, storefrontStory: story.trim(),
        ...(listingsReady ? { storefrontCategories: categories, storefrontPicks: featured.map(item => item._id) } : {}),
        ...media
      })
      login(data)
      if (imageEnabled) setImages({})
      setName(data.sellerProfile.storeName)
      if (buying) {
        const result = await checkoutStorefront({ marketCode: market.code, months: term })
        window.location.assign(result.data.url)
        return
      }
      const isPublished = data.sellerProfile.storefrontPublished === true
      setPublish(isPublished)
      setFeedback({ type: 'success', text: isPublished ? 'Storefront publication saved.' : 'Storefront saved. Public directory listing is off.' })
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data?.errors?.[0]?.message
        || error.response?.data?.message || 'Your changes could not be saved. Try again.' })
    } finally {
      setUploading(false)
      setSaving(false)
    }
  }

  const previewName = name.trim() || 'Your store name'
  const bannerUrl = images.hero === undefined ? profile.storefrontImageUrl : images.hero?.url
  const storyImageUrl = images.story === undefined ? profile.storefrontStoryImageUrl : images.story?.url
  const storefront = sellerStorefrontPath({ seller: user._id, marketCode: market.code })

  return (
    <div className='glory-page'>
      <Navbar />
      <main className='glory-storefront-builder'>
        <Link className='glory-storefront-builder-back' to='/seller'><FiArrowLeft aria-hidden='true' /> Seller Dashboard</Link>
        <h1>Build your storefront</h1>
        {advertisingSelection && <p className='glory-storefront-ad-step'>Save the public name and design shoppers will see when they open your ad.</p>}
        <div className='glory-storefront-builder-layout'>
          <form className='glory-storefront-builder-form' onSubmit={saveStorefront}>
            <label htmlFor='storefront-name'>Public store name</label>
            <input id='storefront-name' value={name} maxLength={80} required disabled={saving}
              onChange={event => { setName(event.target.value); setFeedback(null) }} />

            <fieldset disabled={saving}>
              <legend>Storefront theme</legend>
              <div className='glory-storefront-builder-themes'>
                {storefrontThemes.map(option => (
                  <label key={option.value}>
                    <input type='radio' name='storefront-theme' value={option.value} checked={theme === option.value}
                      onChange={() => { setTheme(option.value); setFeedback(null) }} />
                    <span className={`glory-storefront-swatch ${storefrontThemeClass(option.value)}`} aria-hidden='true' />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className='glory-storefront-layout-editor' disabled={saving}>
              <legend>Page sections</legend>
              {design('hero', 'Hero banner')}
              {sections.map((key, index) => (
                <div key={key}>
                  {design(key, storefrontSections[key])}
                  <button type='button' aria-label={'Move ' + storefrontSections[key] + ' up'} disabled={!index} onClick={() => move(index, -1)}>↑</button>
                  <button type='button' aria-label={'Move ' + storefrontSections[key] + ' down'} disabled={index === sections.length - 1} onClick={() => move(index, 1)}>↓</button>
                </div>
              ))}
              {listings.length > 0 && <>
                <label htmlFor="storefront-category">Category rows</label>
                <select id="storefront-category" value="" disabled={available.every(item => categories.includes(item))}
                  onChange={event => setCategories([...categories, event.target.value])}>
                  <option value="" disabled>Add a category</option>
                  {available.filter(item => !categories.includes(item)).map(item => <option key={item}>{item}</option>)}
                </select>
                {categories.map((category, index) => (
                  <div key={category}>
                    {design(category, category)}
                    <button type="button" aria-label={'Move ' + category + ' up'} disabled={!index}
                      onClick={() => move(index, -1, categories, setCategories)}>↑</button>
                    <button type="button" aria-label={'Move ' + category + ' down'} disabled={index === categories.length - 1}
                      onClick={() => move(index, 1, categories, setCategories)}>↓</button>
                    <button type="button" aria-label={'Remove ' + category} onClick={() => setCategories(categories.filter(item => item !== category))}>×</button>
                  </div>
                ))}
              </>}
              {listings.length > 0 && <>
                <label htmlFor='storefront-picks'>Featured products ({featured.length}/4)</label>
                <select id='storefront-picks' value='' disabled={featured.length >= 4} onChange={event => setPicks([...picks, event.target.value])}>
                  <option value='' disabled>Choose a product</option>
                  {listings.filter(item => !picks.includes(item._id) && item.countInStock > 0).map(item =>
                    <option key={item._id} value={item._id}>{item.name}</option>)}
                </select>
                {featured.map(item => <div key={item._id}><span>{item.name}</span>
                  <button type='button' onClick={() => setPicks(picks.filter(id => id !== item._id))}>Remove</button>
                </div>)}
              </>}
            </fieldset>
            <fieldset className="glory-storefront-terms" disabled={saving || uploading || checking || reading.hero || reading.story}>
              <legend>Storefront access</legend>
              {billing?.expiresAt && <p>{billing.active ? 'Active until' : 'Expired on'} {new Date(billing.expiresAt).toLocaleDateString(market.locale, { dateStyle: 'long' })}</p>}
              {billing && <>
                <p>One payment. Renew manually. Ads cost extra.</p>
                {billing.terms.map(option => <label key={option.months}>
                  <input type="radio" name="term" checked={term === option.months} onChange={() => setTerm(option.months)} />
                  <span>{option.months === 12 ? '1 year' : option.months + ' months'}</span>
                  <strong>{formatMinorCurrency(option.feeMinor, billing.currency)}</strong>
                </label>)}
                {!billing.enabled && <p>Checkout is currently unavailable in {market.name}.</p>}
                <button className="glory-btn" type="button" disabled={!billing.enabled || Boolean(reference)}
                  onClick={event => {
                    const form = event.currentTarget.form
                    if (form.reportValidity()) saveStorefront(event, true)
                  }}>
                  {billing.active ? 'Renew storefront' : 'Save and pay'} · {formatMinorCurrency(billing.terms.find(item => item.months === term).feeMinor, billing.currency)}
                </button>
              </>}
              {checking && <p role="status">Checking storefront access…</p>}
              {paymentMessage && <p role="status">{paymentMessage}</p>}
              {!checking && (reference || !billing) && <button type="button" onClick={() => setAttempt(attempt + 1)}>Check again</button>}
            </fieldset>
            <label className='glory-storefront-publish'>
              <input type='checkbox' checked={Boolean(publish && billing?.active)} disabled={saving || !billing?.active}
                onChange={event => { setPublish(event.target.checked); setFeedback(null) }} />
              <span>Publish my storefront on Glory</span>
            </label>
            <p className='glory-storefront-publish-help'>Your products remain searchable after your storefront expires. Your design stays saved.</p>

            {feedback && <Message type={feedback.type} text={feedback.text} />}
            <button className='glory-btn' type='submit' disabled={saving || uploading || reading.hero || reading.story}>{uploading ? 'Uploading images…' : saving ? 'Saving…' : 'Save storefront'}</button>
          </form>

          <section className='glory-storefront-builder-preview' aria-labelledby='storefront-preview-title'>
            <div className='glory-storefront-builder-preview-top'>
              <h2 id='storefront-preview-title'>Storefront preview</h2>
              <a href='#storefront-name'>Edit</a>
              {billing?.active && profile.storefrontPublished && listingCount > 0 && <Link to={storefront}>View live storefront <FiArrowUpRight aria-hidden='true' /></Link>}
            </div>
            <div className={`glory-storefront-banner ${sectionStyle({ layouts, motion }, 'hero')} ${storefrontThemeClass(theme)}${bannerUrl ? ' has-cover' : ''}`}>
              <div className='glory-storefront-intro'>
                <h3>{previewName}</h3>
                <p>{market.name}</p>
              </div>
              {bannerUrl && <div className='glory-storefront-creative'><img src={bannerUrl} alt='Storefront banner preview' /></div>}
            </div>
            <StorefrontSections store={{ name: previewName, story: story.trim(), storyImageUrl, sections, featured, rows, layouts, motion }} items={listings} demo />
            {listingCount === 0 && <p>A published storefront needs an approved listing before shoppers can visit. <Link to='/seller'>Manage products</Link></p>}
            {listingCount > 0 && <p>{listingCount} {listingCount === 1 ? 'approved product' : 'approved products'} ready for your storefront.</p>}
          </section>
        </div>
        {advertisingSelection && profile.storeName && (
          <section className='glory-storefront-ad-next' aria-labelledby='storefront-ad-next-title'>
            <div>
              <h2 id='storefront-ad-next-title'>Set up your campaign</h2>
              <p>{listingCount === 0
                ? 'Before you can book, complete seller setup and get an in-stock product approved.'
                : 'Confirm your placement and dates. Glory reviews hero and video creative before payment.'}</p>
            </div>
            <Link className='glory-btn' to={`/seller?${new URLSearchParams({ campaign: advertisingSelection.campaign })}#homepage-advertising`}>Continue to campaign setup <FiArrowUpRight aria-hidden='true' /></Link>
          </section>
        )}
      </main>
      <Footer />
    </div>
  )
}

export default StorefrontBuilderPage
