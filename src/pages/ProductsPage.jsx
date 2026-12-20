import './NigeriaMarket.css'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import {
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
  FiSearch,
  FiSliders,
  FiX,
} from 'react-icons/fi'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ProductCard from '../components/ProductCard'
import Loader from '../components/Loader'
import { getProducts } from '../api'
import { useMarket } from '../context/MarketContext'
import { categoryProductTypes, jewelleryMaterialFilters, productTypesForCategory } from '../utils/catalogTaxonomy'
import { formatCurrency } from '../utils/currency'
import { departmentMenus, getDepartmentPath } from '../data/departmentNavigation'

const candleCategory = 'Scented Candles'
const candleProductTypes = ['Jar Candle', 'Pillar Candle', 'Wax Melt', 'Candle Gift Set', 'Other Home Fragrance']
const catalogueCategories = [...Object.keys(categoryProductTypes), candleCategory].sort()
const productTypeLabels = Object.fromEntries(Object.values(departmentMenus).map(menu => [
  menu.category,
  Object.fromEntries([
    ...menu.groups.flatMap(group => group.links.filter(([, , category]) => !category)),
    ...menu.pictures.filter(([, , , material]) => !material),
  ].filter(([, value]) => value).map(([label, value]) => [value, label])),
]))
const getCategoryLabel = category => category === 'Nails' ? 'Nails & Feet Care' : category

const priceBreaks = {
  GBP: [25, 50, 100],
  USD: [30, 60, 120],
  CAD: [40, 80, 160],
  NGN: [10000, 30000, 75000]
}

const getPriceRanges = (market) => {
  const [low, middle, high] = priceBreaks[market.currency] || priceBreaks.GBP
  return [
    { label: 'All prices', value: 'all' },
    { label: `Under ${formatCurrency(low, market.currency, market.locale)}`, value: `0-${low}` },
    { label: `${formatCurrency(low, market.currency, market.locale)} - ${formatCurrency(middle, market.currency, market.locale)}`, value: `${low}-${middle}` },
    { label: `${formatCurrency(middle, market.currency, market.locale)} - ${formatCurrency(high, market.currency, market.locale)}`, value: `${middle}-${high}` },
    { label: `Above ${formatCurrency(high, market.currency, market.locale)}`, value: `${high}-100000000` },
  ]
}

const sortOptions = [
  { label: 'Newest first', value: 'newest' },
  { label: 'Price: low to high', value: 'price_asc' },
  { label: 'Price: high to low', value: 'price_desc' },
  { label: 'Top rated', value: 'rating' },
]

const ProductsPage = () => {
  const navigate = useNavigate()
  const { market } = useMarket()
  const { brand: brandRoute } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [facets, setFacets] = useState({ categories: [], brands: [], productTypes: [] })
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [catalogError, setCatalogError] = useState('')
  const [outsideMarket, setOutsideMarket] = useState(false)
  const [searchDraft, setSearchDraft] = useState(searchParams.get('q') || '')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const categoryRail = useRef(null)
  const previousRailTop = useRef(null)
  const previousRailCategory = useRef(null)

  const category = searchParams.get('category') || ''
  const productType = searchParams.get('productType') || ''
  const material = category === 'Jewellery' ? searchParams.get('material') || '' : ''
  const query = searchParams.get('q') || ''
  const brand = brandRoute ? decodeURIComponent(brandRoute) : (searchParams.get('brand') || '')
  const priceRange = searchParams.get('price') || 'all'
  const sort = searchParams.get('sort') || 'newest'
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const priceRanges = getPriceRanges(market)

  useLayoutEffect(() => {
    const rail = categoryRail.current
    const previousTop = previousRailTop.current
    const categoryChanged = previousRailCategory.current !== category
    previousRailTop.current = null
    previousRailCategory.current = category
    if (!rail) return

    if (categoryChanged) rail.scrollLeft = 0
    const activeTab = rail.querySelector('[aria-pressed="true"]')
    if (activeTab) {
      const railBounds = rail.getBoundingClientRect()
      const tabBounds = activeTab.getBoundingClientRect()
      if (tabBounds.left < railBounds.left) rail.scrollLeft += tabBounds.left - railBounds.left
      if (tabBounds.right > railBounds.right) rail.scrollLeft += tabBounds.right - railBounds.right
    }

    if (previousTop !== null) {
      if (categoryChanged) activeTab?.focus({ preventScroll: true })
      const shift = rail.getBoundingClientRect().top - previousTop
      if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: 'instant' })
    }
  }, [category, productType])

  const selectRailOption = (value) => {
    if (category ? value === productType : !value && !productType) return
    previousRailTop.current = categoryRail.current.getBoundingClientRect().top
    const next = new URLSearchParams(searchParams)
    if (category) {
      if (value) next.set('productType', value)
      else next.delete('productType')
    } else {
      if (value) next.set('category', value)
      else next.delete('category')
      next.delete('productType')
      next.delete('material')
    }
    next.delete('page')
    setSearchParams(next, { state: { preserveScroll: true } })
  }

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (!value || value === 'all') next.delete(key)
    else next.set(key, value)
    if (key !== 'page') next.delete('page')
    setSearchParams(next)
  }

  useEffect(() => {
    let active = true
    const fetchProducts = async () => {
      setLoading(true)
      try {
        const [minPrice, maxPrice] = priceRange === 'all' ? [] : priceRange.split('-')
        const params = {
          meta: 'true',
          market: market.code,
          q: query || undefined,
          category: category || undefined,
          productType: productType || undefined,
          material: material || undefined,
          brand: brand || undefined,
          minPrice,
          maxPrice,
          sort,
          page,
          limit: 24,
        }
        const local = await getProducts(params)
        const searchOtherMarkets = Boolean(market.code !== 'NG' && query && priceRange === 'all' && !local.data.pagination?.total)
        const { data } = searchOtherMarkets ? await getProducts({ ...params, market: 'all' }) : local
        if (!active) return
        setOutsideMarket(searchOtherMarkets && Boolean(data.items?.length))
        setProducts(data.items || [])
        setFacets(data.facets || { categories: [], brands: [], productTypes: [] })
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 })
        setCatalogError('')
      } catch (error) {
        if (active) setCatalogError('We could not load the live product catalogue. Please try again shortly.')
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchProducts()
    return () => { active = false }
  }, [brand, category, market.code, material, page, priceRange, productType, query, sort])

  useEffect(() => {
    document.body.style.overflow = mobileFiltersOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileFiltersOpen])

  useEffect(() => {
    setSearchDraft(query)
  }, [query])

  const submitSearch = (event) => {
    event.preventDefault()
    updateParam('q', searchDraft.trim())
  }

  const clearFilters = () => {
    setSearchDraft('')
    setMobileFiltersOpen(false)
    if (brandRoute && !category) {
      navigate('/products')
      return
    }
    setSearchParams(new URLSearchParams(category ? { category } : {}))
  }

  const activeFilterCount = [
    productType,
    material,
    query,
    brandRoute && category ? '' : brand,
    priceRange !== 'all' ? priceRange : '',
  ].filter(Boolean).length

  const categoryLabel = getCategoryLabel(category)
  const availableProductTypes = [...new Set([
    ...(category === candleCategory ? candleProductTypes : productTypesForCategory(category)),
    ...(productType ? [productType] : []),
  ])]
  const railValue = category ? productType : ''
  const railOptions = category ? availableProductTypes : catalogueCategories
  const allOption = category ? `All ${categoryLabel.toLowerCase()}` : 'All beauty'
  const typeLabel = item => productTypeLabels[category]?.[item] || item
  const pageTitle = brand || productType || categoryLabel || 'All beauty'

  return (
    <div className='glory-page glory-catalog-page glory-catalog-v2' data-market={market.code.toLowerCase()}>
      <Navbar />

      <header className='glory-catalog-hero'>
        <div className='glory-catalog-shell glory-catalog-hero-inner'>
          <div>
            <span className='glory-catalog-label'>Glory {market.name}</span>
            <h1>{pageTitle}</h1>
            <p>
              {loading
                ? 'Loading the latest edit...'
                : `${pagination.total} product${pagination.total === 1 ? '' : 's'} in this catalogue.`}
            </p>
          </div>
          <form className='glory-catalog-search-v2' onSubmit={submitSearch} role='search'>
            <FiSearch size={19} aria-hidden='true' />
            <input
              value={searchDraft}
              onChange={event => setSearchDraft(event.target.value)}
              placeholder='Search products and brands'
              aria-label='Search products and brands'
            />
            {searchDraft && (
              <button
                className='glory-catalog-search-clear'
                type='button'
                onClick={() => {
                  setSearchDraft('')
                  updateParam('q', '')
                }}
                aria-label='Clear search'
              >
                <FiX size={17} />
              </button>
            )}
            <button className='glory-catalog-search-submit' type='submit'>Search</button>
          </form>
        </div>
      </header>

      <nav ref={categoryRail} className='glory-category-rail' aria-label={category ? `${categoryLabel} product types` : 'Product categories'}>
        <div className='glory-catalog-shell'>
          <button type='button' aria-pressed={!railValue} className={!railValue ? 'active' : ''} onClick={() => selectRailOption('')}>
            {allOption}
          </button>
          {railOptions.map(item => (
            <button type='button' key={item} aria-pressed={railValue === item} className={railValue === item ? 'active' : ''} onClick={() => selectRailOption(item)}>
              {category ? typeLabel(item) : getCategoryLabel(item)}
            </button>
          ))}
        </div>
      </nav>

      <main className='glory-catalog-shell glory-catalog-body'>
        <div className='glory-catalog-mobile-tools'>
          <button type='button' onClick={() => setMobileFiltersOpen(true)}>
            <FiSliders size={17} />
            Filters
            {activeFilterCount > 0 && <span>{activeFilterCount}</span>}
          </button>
          <label>
            <span className='sr-only'>Sort products</span>
            <select value={sort} onChange={event => updateParam('sort', event.target.value)}>
              {sortOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        </div>

        {mobileFiltersOpen && (
          <button
            type='button'
            className='glory-catalog-filter-scrim'
            onClick={() => setMobileFiltersOpen(false)}
            aria-label='Close filters'
          />
        )}

        <aside className={`glory-catalog-filter-panel ${mobileFiltersOpen ? 'is-open' : ''}`}>
          <div className='glory-catalog-filter-heading'>
            <div>
              <span>Refine</span>
              <strong>Filters</strong>
            </div>
            <button type='button' onClick={() => setMobileFiltersOpen(false)} aria-label='Close filters'>
              <FiX size={20} />
            </button>
          </div>

          <label>
            <span>Price</span>
            <select value={priceRange} onChange={event => updateParam('price', event.target.value)}>
              {priceRanges.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>

          {!brandRoute && (
            <label>
              <span>Brand</span>
              <select value={brand} onChange={event => updateParam('brand', event.target.value)}>
                <option value=''>All brands</option>
                {facets.brands.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
          )}

          {category && (
            <label>
              <span>Product type</span>
              <select aria-label='Product type' value={productType} onChange={event => updateParam('productType', event.target.value)}>
                <option value=''>{allOption}</option>
                {availableProductTypes.map(item => <option key={item} value={item}>{typeLabel(item)}</option>)}
              </select>
            </label>
          )}

          {category === 'Jewellery' && (
            <label>
              <span>Material</span>
              <select aria-label='Jewellery material' value={material} onChange={event => updateParam('material', event.target.value)}>
                <option value=''>All materials</option>
                {Object.entries(jewelleryMaterialFilters).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          )}

          <label>
            <span>Sort</span>
            <select value={sort} onChange={event => updateParam('sort', event.target.value)}>
              {sortOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>

          <button type='button' className='glory-catalog-reset' onClick={clearFilters} disabled={activeFilterCount === 0}>
            <FiRefreshCw size={15} />
            Clear filters
          </button>
        </aside>

        <section className='glory-catalog-results-v2' aria-busy={loading}>
          <div className='glory-catalog-results-bar'>
            <span>
              {loading ? 'Preparing products' : `Showing ${products.length} of ${pagination.total}`}
            </span>
            {activeFilterCount > 0 && (
              <button type='button' onClick={clearFilters}>Clear all</button>
            )}
          </div>

          {loading ? <Loader /> : catalogError ? (
            <div className='glory-catalog-alert glory-catalog-alert-v2'>
              <FiRefreshCw size={23} aria-hidden='true' />
              <strong>Catalogue connection issue</strong>
              <span>{catalogError}</span>
            </div>
          ) : products.length === 0 ? (
            <div className='glory-catalog-empty-v2'>
              {market.code === 'NG' ? (
                <>
                  <strong>{activeFilterCount ? 'No matching products in Nigeria yet.' : 'No products in this section yet.'}</strong>
                  {category && activeFilterCount > 0 && (
                    <Link to={getDepartmentPath(category)}>Browse all {categoryLabel.toLowerCase()}</Link>
                  )}
                  <Link to='/products'>Browse all products in Nigeria</Link>
                </>
              ) : (
                <>
                  <strong>No matches in this edit.</strong>
                  <span>Try removing a filter or searching for another product.</span>
                  <button type='button' onClick={clearFilters}>Reset catalogue</button>
                </>
              )}
            </div>
          ) : (
            <>
              {outsideMarket && (
                <p className='glory-catalog-market-note'>No matches in {market.name}. These listings are from other marketplaces.</p>
              )}
              {products.some(product => product.catalogueReferenceId) && (
                <p className='glory-catalog-market-note'>Catalogue previews are for browsing. Local stock is unavailable.</p>
              )}
              <div className='glory-product-grid glory-catalog-product-grid'>
                {products.map(product => <ProductCard key={product._id} product={product} showMarket={outsideMarket} />)}
              </div>
            </>
          )}

          {pagination.pages > 1 && (
            <nav className='glory-pagination-v2' aria-label='Catalogue pages'>
              <button
                disabled={page <= 1}
                onClick={() => updateParam('page', String(page - 1))}
                aria-label='Previous page'
              >
                <FiChevronLeft size={17} />
              </button>
              <span>Page {pagination.page} of {pagination.pages}</span>
              <button
                disabled={page >= pagination.pages}
                onClick={() => updateParam('page', String(page + 1))}
                aria-label='Next page'
              >
                <FiChevronRight size={17} />
              </button>
            </nav>
          )}
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default ProductsPage
