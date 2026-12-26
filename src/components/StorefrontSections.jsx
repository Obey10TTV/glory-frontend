import ProductCard from './ProductCard'
import { storefrontSections } from '../utils/sellerStorefront'
import { getProductCardImageUrl, getProductReferenceImage } from '../utils/productImage'
import { formatCurrency } from '../utils/currency'

export default function StorefrontSections({ store, items, demo, children }) {
  const order = store.sections || Object.keys(storefrontSections)
  const visible = order.filter(key => key === 'products' ||
    (key === 'story' && store.story) || (key === 'picks' && store.featured?.length))
  return (
    <>
      {visible.length > 1 && <nav className='glory-storefront-nav' aria-label='Store sections'>
        {visible.map(key => <a key={key} href={'#storefront-' + key}>{storefrontSections[key]}</a>)}
      </nav>}
      {visible.map(key => (
        <section key={key} className={'glory-storefront-products glory-storefront-' + key}
          id={'storefront-' + key} aria-labelledby={'storefront-' + key + '-title'}>
          <h2 id={'storefront-' + key + '-title'}>{key === 'products' ? 'Shop ' + store.name : storefrontSections[key]}</h2>
          {key === 'story' ? <p>{store.story}</p> : (
            <div className='glory-storefront-grid'>
              {(key === 'picks' ? store.featured : items).map(product => demo ? (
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
              ) : <ProductCard key={product._id} product={product} compact />)}
            </div>
          )}
          {key === 'products' && children}
        </section>
      ))}
    </>
  )
}
