import { useState } from 'react'
import { getSellerStorefront } from '../api'
import ProductRail from './ProductRail'
import { storefrontSections, sectionStyle } from '../utils/sellerStorefront'
import { getProductCardImageUrl, getProductReferenceImage } from '../utils/productImage'
import { formatCurrency } from '../utils/currency'

function sampleCard(product) {
  return (
    <article className='glory-storefront-sample' key={product._id}>
      <img src={getProductCardImageUrl(product)} alt={product.name} loading='lazy' />
      <small>{product.brand}</small>
      <strong>{product.name}</strong>
      {product.price != null && <span>{formatCurrency(product.price, product.currency)}</span>}
      <span>Sample only</span>
      {getProductReferenceImage(product)?.description && <details>
        <summary>Product details</summary>
        <p>{getProductReferenceImage(product).description}</p>
        {getProductReferenceImage(product).source && <a href={getProductReferenceImage(product).source} target='_blank' rel='noreferrer'>
          {getProductReferenceImage(product).credit}
        </a>}
      </details>}
    </article>
  )
}

function CategoryRow({ row, store, sellerId, demo }) {
  const [extra, setExtra] = useState([])
  const [page, setPage] = useState(1)
  const [more, setMore] = useState(row.more)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const { category } = row
  const items = [...row.items, ...extra]
  const loadMore = async () => {
    setBusy(true)
    setError(false)
    try {
      const { data } = await getSellerStorefront(sellerId, {
        market: store.marketCode, category, page: page + 1
      })
      setPage(page + 1)
      setExtra([...extra, ...data.items])
      setMore(data.more)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className={'glory-storefront-products ' + sectionStyle(store, category)} id={'storefront-' + category}>
      <h2>{category}</h2>
      <ProductRail label={category} products={items} renderProduct={demo ? sampleCard : undefined} />
      {more && <button type="button" className="glory-storefront-more" disabled={busy} onClick={loadMore}>
        {busy ? 'Loading…' : 'Load more ' + category}
      </button>}
      {error && <p role="alert">Could not load more products. Try again.</p>}
    </section>
  )
}

export default function StorefrontSections({ store, items, demo, children, sellerId }) {
  const order = store.sections || Object.keys(storefrontSections)
  const rows = store.rows || []
  const visible = order.filter(key => key === 'products' ||
    (key === 'story' && store.story) || (key === 'picks' && store.featured?.length))
  const links = visible.flatMap(key => key === 'products' ? [...rows.map(row => row.category), key] : [key])
  return (
    <>
      {links.length > 1 && <nav className='glory-storefront-nav' aria-label='Store sections'>
        {links.map(key => <a key={key} href={'#storefront-' + encodeURIComponent(key)}>{storefrontSections[key] || key}</a>)}
      </nav>}
      {visible.map(key => (
        <div key={key}>
          {key === 'products' && rows.map(row =>
            <CategoryRow key={row.category} row={row} store={store} sellerId={sellerId} demo={demo} />)}
          <section className={'glory-storefront-products glory-storefront-' + key + ' ' + sectionStyle(store, key) + (key === 'story' && store.storyImageUrl ? ' has-photo' : '')}
            id={'storefront-' + key} tabIndex={key === 'products' ? -1 : undefined} aria-labelledby={'storefront-' + key + '-title'}>
            <h2 id={'storefront-' + key + '-title'}>{storefrontSections[key]}</h2>
            {key === 'story' ? <>
              {store.storyImageUrl && <img className="glory-storefront-story-image" src={store.storyImageUrl} alt="" loading="lazy" />}
              <p>{store.story}</p>
            </> : (
              <ProductRail label={storefrontSections[key]} products={key === 'picks' ? store.featured : items}
                renderProduct={demo ? sampleCard : undefined} />
            )}
            {key === 'products' && children}
          </section>
        </div>
      ))}
    </>
  )
}
