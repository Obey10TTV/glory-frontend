import { Link, useNavigate } from 'react-router'
import { useCart } from '../context/CartContext'
import { useUser } from '../context/UserContext'
import { useState, useEffect, useRef } from 'react'
import { FiUser, FiHeart, FiX, FiChevronDown, FiMenu, FiMessageCircle, FiSearch, FiShoppingBag } from 'react-icons/fi'
import { getProductSuggestions } from '../api'
import useIsMobile from '../hooks/useIsMobile'
import MarketFlag from './MarketFlag'
import MarketSelector from './MarketSelector'
import { useMarket } from '../context/MarketContext'
import { getMarket } from '../data/markets'
import { formatCurrency } from '../utils/currency'
import { getWishlistIds } from '../utils/wishlist'
import { getProductCardImageUrl, getProductReferenceImage } from '../utils/productImage'

const Navbar = () => {
  const { user, logout } = useUser()
  const { totalItems } = useCart()
  const { market } = useMarket()
  const navigate = useNavigate()
  const isMobile = useIsMobile(1024)

  const [menuOpen, setMenuOpen] = useState(false)
  const [activeDrop, setActiveDrop] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResult, setSearchResult] = useState(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [mobileDepartmentOpen, setMobileDepartmentOpen] = useState(null)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [wishlistCount, setWishlistCount] = useState(() => getWishlistIds().length)
  const [marketSelectorOpen, setMarketSelectorOpen] = useState(false)
  const searchRef = useRef(null)
  const searchTerm = searchQuery.trim().slice(0, 100)
  const searchKey = `${market.code}:${searchTerm}`
  const searchResults = searchResult?.key === searchKey ? searchResult : null

  useEffect(() => {
    const updateWishlistCount = () => setWishlistCount(getWishlistIds().length)
    window.addEventListener('glory:wishlist-change', updateWishlistCount)
    return () => window.removeEventListener('glory:wishlist-change', updateWishlistCount)
  }, [])

  useEffect(() => {
    if (!searchOpen || !searchTerm) return undefined
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const local = await getProductSuggestions({ market: market.code, q: searchTerm }, controller.signal)
        const outsideMarket = !local.data.items?.length
        const { data } = outsideMarket
          ? await getProductSuggestions({ market: 'all', q: searchTerm }, controller.signal)
          : local
        if (!controller.signal.aborted) setSearchResult({ key: searchKey, items: data.items || [], outsideMarket })
      } catch {
        if (!controller.signal.aborted) setSearchResult({ key: searchKey, items: [], failed: true })
      }
    }, 160)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [market.code, searchKey, searchOpen, searchTerm])

  useEffect(() => {
    if (!searchOpen) return undefined
    const dismiss = (event) => {
      if (!searchRef.current?.contains(event.target)) setSearchOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [searchOpen])

  useEffect(() => {
    if (!isMobile) {
      setDrawerOpen(false)
      setMobileDepartmentOpen(null)
      setMobileSearchOpen(false)
    }
  }, [isMobile])

  useEffect(() => {
    if (!isMobile) return
    document.body.style.overflow = drawerOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [drawerOpen, isMobile])

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const navItems = ['NEW IN', 'SKINCARE', 'HAIRCARE', 'MAKEUP', 'NAILS', 'LASHES', 'BODY CARE', 'FRAGRANCE', 'CANDLES', 'ABOUT', 'SELL ON GLORY']

  const navRoutes = {
    'NEW IN': '/products',
    SKINCARE: '/products?category=Skincare',
    HAIRCARE: '/products?category=Haircare',
    MAKEUP: '/products?category=Makeup',
    NAILS: '/products?category=Nails',
    LASHES: '/products?category=Lashes',
    'BODY CARE': '/products?category=Body%20Care',
    FRAGRANCE: '/products?category=Fragrance',
    CANDLES: '/products?category=Scented%20Candles',
    ABOUT: '/about',
    'SELL ON GLORY': '/register?type=seller',
  }

  const getNavPath = (item) => navRoutes[item] || '/products'
  const megaProductTypes = {
    SKINCARE: {
      Serums: 'Serum',
      Moisturisers: 'Moisturiser',
      Cleansers: 'Cleanser',
      Toners: 'Toner',
      Sunscreen: 'SPF',
      'Eye Cream': 'Eye Care'
    },
    HAIRCARE: {
      Shampoos: 'Shampoo',
      Conditioners: 'Conditioner',
      'Hair Oils': 'Hair Oil',
      'Growth Serums': 'Growth Serum',
      'Leave-In': 'Leave-in Conditioner',
      'Heat Protectant': 'Heat Protectant'
    },
    MAKEUP: {
      Foundation: 'Foundation',
      Concealer: 'Concealer',
      Blush: 'Blush',
      Highlighter: 'Highlighter',
      'Setting Powder': 'Powder',
      Lipstick: 'Lipstick',
      'Lip Gloss': 'Lip Gloss',
      Mascara: 'Mascara',
      Eyeshadow: 'Eyeshadow',
      Eyeliner: 'Eyeliner'
    }
  }
  const getMegaMenuPath = (category, link) => {
    const toolProductTypes = { Brushes: 'Brush', Combs: 'Comb' }
    if (toolProductTypes[link]) {
      return `/products?category=${encodeURIComponent('Tools & Accessories')}&productType=${encodeURIComponent(toolProductTypes[link])}`
    }
    const productType = megaProductTypes[category]?.[link]
    return productType
      ? `${getNavPath(category)}&productType=${encodeURIComponent(productType)}`
      : getNavPath(category)
  }

  const megaMenus = {
    SKINCARE: {
      cols: [
        { title: 'BY CONCERN', links: ['Brightening', 'Acne Control', 'Anti-Ageing', 'Hydration', 'Dark Spots', 'Sensitive Skin'] },
        { title: 'PRODUCT TYPE', links: ['Serums', 'Moisturisers', 'Cleansers', 'Toners', 'Sunscreen', 'Eye Cream'] },
        { title: 'SHOP BY BRAND', links: ['Nuban Skin', 'Zaron', 'Dr. Sheth\'s', 'The Ordinary', 'CeraVe', 'Neutrogena'] }
      ],
      featured: { title: 'Glass Skin Edit', sub: 'Top rated serums for flawless skin', link: '/products?category=Skincare' }
    },
    HAIRCARE: {
      cols: [
        { title: 'HAIR TYPE', links: ['Natural Hair', 'Relaxed Hair', 'Loc Care', 'Scalp Treatment', '4C Hair', 'Low Porosity'] },
        { title: 'PRODUCTS', links: ['Shampoos', 'Conditioners', 'Hair Oils', 'Growth Serums', 'Leave-In', 'Heat Protectant'] },
        { title: 'CONCERNS', links: ['Hair Growth', 'Breakage', 'Dry Hair', 'Dandruff', 'Frizz Control', 'Shine'] }
      ],
      featured: { title: 'Natural Hair Edit', sub: 'Everything your curls need', link: '/products?category=Haircare' }
    },
    MAKEUP: {
      cols: [
        { title: 'FACE', links: ['Foundation', 'Concealer', 'Blush', 'Highlighter', 'Setting Powder', 'Primer'] },
        { title: 'EYES & LIPS', links: ['Lipstick', 'Lip Gloss', 'Mascara', 'Eyeshadow', 'Eyeliner', 'Brow Products'] },
        { title: 'TOOLS', links: ['Brushes', 'Combs', 'Sponges', 'Lashes', 'Nails', 'Accessories'] }
      ],
      featured: { title: 'New Arrivals', sub: 'Fresh makeup drops this week', link: '/products?category=Makeup' }
    }
  }

  const searchPath = `/products?${new URLSearchParams({ q: searchTerm })}`
  const finishSearch = () => {
    setSearchQuery('')
    setSearchOpen(false)
    setMobileSearchOpen(false)
  }
  const handleSearchKey = (event) => {
    if (event.key === 'Escape') {
      setSearchOpen(false)
    } else if (event.key === 'Enter' && searchTerm) {
      event.preventDefault()
      navigate(searchPath)
      finishSearch()
    }
  }

  const renderSearchResults = () => searchOpen && searchTerm && (
    <div className='glory-search-suggestions' id='glory-search-suggestions' aria-label='Product suggestions'>
      {!searchResults && <p role='status'>Searching {market.name}…</p>}
      {searchResults?.failed && <p role='status'>Suggestions are temporarily unavailable.</p>}
      {searchResults && !searchResults.failed && !searchResults.items.length && (
        <>
          <p role='status'>No products match this search.</p>
          <button className='glory-search-change-market' type='button' onClick={() => {
            setSearchOpen(false)
            setMarketSelectorOpen(true)
          }}>Change marketplace</button>
        </>
      )}
      {searchResults?.outsideMarket && searchResults.items.length > 0 && (
        <p role='status'>Matches from other marketplaces</p>
      )}
      {searchResults?.items.map((product) => {
        const listingMarket = product.marketCode ? getMarket(product.marketCode) : market
        const photo = getProductCardImageUrl(product)
        const reference = getProductReferenceImage(product)
        const illustrated = reference?.illustration && reference.image === photo
        return (
          <Link key={product._id} className='glory-search-suggestion' to={`/products/${product._id}`} onClick={finishSearch}>
            {photo && <img src={photo} alt='' width={42} height={42} />}
            <span><strong>{product.name}</strong><small>{[product.brand, product.category, illustrated && 'AI illustration', product.catalogueReferenceId && 'Catalogue preview', searchResults.outsideMarket && listingMarket.name].filter(Boolean).join(' · ')}</small></span>
            <b>{formatCurrency(product.price, product.currency || listingMarket.currency, listingMarket.locale)}</b>
          </Link>
        )
      })}
      <Link className='glory-search-more' to={searchPath} onClick={finishSearch}>See all results for “{searchTerm}”</Link>
    </div>
  )

  return (
    <>
      {/* TOP BAR */}
      <div className='glory-announcement-bar' style={{
        background: '#111', color: 'rgba(255,255,255,0.8)',
        fontSize: isMobile ? '10px' : '11px',
        textAlign: 'center', padding: isMobile ? '7px 10px' : '9px',
        letterSpacing: '0.06em', fontFamily: "'Inter', sans-serif",
        fontWeight: '500', lineHeight: '1.6'
      }}>
        <b style={{ color: '#fff' }}>{market.announcement}</b>
        {!isMobile && (
          <span>
            &nbsp;-&nbsp;<b style={{ color: '#fff' }}>CURATED DEPARTMENTS</b>
            &nbsp;-&nbsp;<b style={{ color: '#fff' }}>SELL ON GLORY</b> - Apply to open your store
          </span>
        )}
        {false && !isMobile && (
          <>
            &nbsp;·&nbsp;<b style={{ color: '#fff' }}>100% AUTHENTIC</b> products only
            &nbsp;·&nbsp;<b style={{ color: '#fff' }}>SELL ON GLORY</b> — Start your store today
          </>
        )}
      </div>

      {/* MAIN NAV */}
      <nav className='glory-navbar' style={{
        background: '#fff',
        borderBottom: '1px solid #e5e5e5',
        position: 'sticky', top: 0, zIndex: 1000,
      }}>
        {/* TOP ROW */}
        <div className='glory-navbar-main-row' style={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between',
          padding: isMobile ? '0 16px' : '0 40px',
          height: isMobile ? '58px' : '70px',
          gap: isMobile ? '12px' : '24px'
        }}>
          {isMobile && (
            <button
              className='glory-navbar-icon-button'
              onClick={() => setDrawerOpen(true)}
              aria-label='Open navigation menu'
              aria-expanded={drawerOpen}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: '44px', height: '44px', padding: 0, flexShrink: 0
              }}
            >
              <FiMenu size={22} color='#111' />
            </button>
          )}

          {/* LOGO AND MARKET */}
          <div className='glory-navbar-brand-lockup'>
            <Link className='glory-navbar-logo' to={`/${market.slug}`} style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: '900', fontSize: isMobile ? '18px' : '24px',
              color: '#111', textDecoration: 'none',
              letterSpacing: '0', flexShrink: 0,
              display: 'flex', alignItems: 'center'
            }}>
              GLORY.
            </Link>
            {!isMobile && (
              <button
                type='button'
                className='glory-currency-badge'
                onClick={() => setMarketSelectorOpen(true)}
                aria-label={`Change marketplace. Current marketplace ${market.name}, prices in ${market.currency}`}
                aria-haspopup='dialog'
                aria-expanded={marketSelectorOpen}
              >
                <span className='glory-market-trigger-flag'><MarketFlag market={market} size={20} /></span>
                <span className='glory-currency-badge-label'>{market.code === 'US' ? 'US' : market.shortName}</span>
                <FiChevronDown className='glory-market-trigger-chevron' size={14} aria-hidden='true' />
              </button>
            )}
          </div>

          {/* DESKTOP SEARCH BAR */}
          {!isMobile && (
            <div ref={searchRef} className='glory-navbar-search' style={{ flex: 1, maxWidth: '600px', position: 'relative' }}>
              <div style={{
                display: 'flex', alignItems: 'center',
                background: '#f5f5f5', borderRadius: '999px',
                padding: '0 16px', height: '44px',
                border: '1px solid transparent',
                transition: 'border-color 0.2s'
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2" style={{ flexShrink: 0 }}>
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                <input
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={event => { setSearchQuery(event.target.value); setSearchOpen(true) }}
                  onKeyDown={handleSearchKey}
                  aria-label='Search products'
                  maxLength={100}
                  placeholder="Search for products, brands, categories..."
                  style={{
                    flex: 1, border: 'none', outline: 'none',
                    background: 'transparent', fontSize: '14px',
                    color: '#111', marginLeft: '10px',
                    fontFamily: "'Inter', sans-serif"
                  }}
                />
                {searchQuery && (
                  <button type='button' aria-label='Clear search' onClick={() => setSearchQuery('')} style={{
                    background: 'none', border: 'none',
                    cursor: 'pointer', color: '#888',
                    display: 'flex', alignItems: 'center'
                  }}>
                    <FiX size={16} />
                  </button>
                )}
              </div>
              {renderSearchResults()}
            </div>
          )}

          {/* RIGHT ICONS */}
          <div className='glory-navbar-actions' style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '16px' : '20px', flexShrink: 0 }}>
            {isMobile && (
              <button
                className='glory-navbar-icon-button'
                onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
                aria-label={mobileSearchOpen ? 'Close search' : 'Open search'}
                aria-expanded={mobileSearchOpen}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: '44px', height: '44px'
                }}
              >
                <FiSearch size={20} color='#111' />
              </button>
            )}

            {user ? (
              <div
                style={{ position: 'relative' }}
                onMouseEnter={() => !isMobile && setMenuOpen(true)}
                onMouseLeave={() => !isMobile && setMenuOpen(false)}
                onClick={() => isMobile && setMenuOpen(!menuOpen)}
              >
                <div
                  className='glory-navbar-action'
                  role='button'
                  tabIndex={0}
                  aria-label='Open account menu'
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    minWidth: '44px', minHeight: '44px', gap: '6px', cursor: 'pointer'
                  }}
                >
                  <FiUser size={20} style={{ color: '#111' }} />
                  {!isMobile && (
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#111' }}>
                      {user.name.split(' ')[0]}
                    </span>
                  )}
                </div>
                {menuOpen && (
                  <div style={{
                    position: 'absolute', right: 0, top: '100%',
                    background: '#fff', border: '1px solid #e5e5e5',
                    minWidth: '200px', zIndex: 999,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.1)'
                  }}>
                    <div style={{
                      padding: '16px', borderBottom: '1px solid #f0f0f0',
                      fontSize: '13px', color: '#888'
                    }}>
                      Signed in as <b style={{ color: '#111' }}>{user.name}</b>
                    </div>
                    {[
                      { label: 'My Account', path: '/account' },
                      { label: 'Archived conversations', path: '/messages' },
                      ...(user.isSeller ? [{ label: 'Seller Dashboard', path: '/seller' }] : []),
                      ...(user.isAdmin ? [{ label: 'Admin Dashboard', path: '/admin' }] : []),
                    ].map(item => (
                      <Link key={item.path} to={item.path} onClick={() => setMenuOpen(false)} style={{
                        display: 'block', padding: '12px 16px',
                        fontSize: '13px', fontWeight: '500',
                        color: '#111', textDecoration: 'none',
                        borderBottom: '1px solid #f5f5f5',
                        transition: 'background 0.15s'
                      }}>
                        {item.label}
                      </Link>
                    ))}
                    <div
                      onClick={handleLogout}
                      style={{
                        display: 'block', padding: '12px 16px',
                        fontSize: '13px', fontWeight: '500',
                        color: '#e74c3c', cursor: 'pointer',
                        transition: 'background 0.15s'
                      }}
                    >
                      Sign Out
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div
                className='glory-navbar-action'
                onClick={() => navigate('/login')}
                role='button'
                tabIndex={0}
                aria-label='Sign in'
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  minWidth: '44px', minHeight: '44px', gap: '6px', cursor: 'pointer'
                }}
              >
                <FiUser size={20} style={{ color: '#111' }} />
                {!isMobile && <span style={{ fontSize: '12px', fontWeight: '600', color: '#111' }}>Sign In</span>}
              </div>
            )}

            <Link className='glory-navbar-cart' to='/cart' aria-label={`Open cart with ${totalItems} ${totalItems === 1 ? 'item' : 'items'}`}>
              <FiShoppingBag size={20} aria-hidden='true' />
              {totalItems > 0 && <span className='glory-nav-count'>{totalItems}</span>}
            </Link>

            {!isMobile && (
              <div
                className='glory-navbar-action'
                style={{
                  position: 'relative', cursor: 'pointer', minWidth: '44px', minHeight: '44px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
                onClick={() => navigate('/wishlist')}
                role='button'
                tabIndex={0}
                aria-label={`Open saved products with ${wishlistCount} items`}
              >
                <FiHeart size={20} style={{ color: '#111' }} />
                {wishlistCount > 0 && <span className='glory-nav-count'>{wishlistCount}</span>}
              </div>
            )}

            {user && (
              <button
                type='button'
                className='glory-navbar-action glory-navbar-icon-button'
                onClick={() => navigate('/messages')}
                aria-label='Open archived conversations'
                style={{
                  background: 'none', border: 'none', position: 'relative', cursor: 'pointer',
                  minWidth: '44px', minHeight: '44px', padding: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
              >
                <FiMessageCircle size={20} style={{ color: '#111' }} />
              </button>
            )}
          </div>
        </div>

        {/* MOBILE SEARCH ROW */}
        {isMobile && mobileSearchOpen && (
          <div ref={searchRef} className='glory-navbar-mobile-search' style={{ padding: '0 16px 14px', position: 'relative' }}>
            <div style={{
              display: 'flex', alignItems: 'center',
              background: '#f5f5f5', borderRadius: '999px',
              padding: '0 14px', height: '42px'
            }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2" style={{ flexShrink: 0 }}>
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
              <input
                autoFocus
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={event => { setSearchQuery(event.target.value); setSearchOpen(true) }}
                onKeyDown={handleSearchKey}
                aria-label='Search products'
                maxLength={100}
                placeholder="Search products..."
                style={{
                  flex: 1, border: 'none', outline: 'none',
                  background: 'transparent', fontSize: '14px',
                  color: '#111', marginLeft: '10px',
                  fontFamily: "'Inter', sans-serif"
                }}
              />
              {searchQuery && (
                <button type='button' aria-label='Clear search' onClick={() => setSearchQuery('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888', display: 'flex' }}>
                  <FiX size={15} />
                </button>
              )}
            </div>
            {renderSearchResults()}
          </div>
        )}

        {/* DESKTOP BOTTOM NAV ROW */}
        {!isMobile && (
          <div className='glory-navbar-desktop-links' style={{
            display: 'flex', alignItems: 'center',
            justifyContent: 'center',
            padding: '0 40px',
            borderTop: '1px solid #f0f0f0',
            height: '44px', gap: '0'
          }}>
            {navItems.map(item => (
              <div
                key={item}
                style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'center' }}
                onMouseEnter={() => setActiveDrop(item)}
                onMouseLeave={() => setActiveDrop(null)}
              >
                <Link
                  to={getNavPath(item)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '4px',
                    height: '100%', padding: '0 14px',
                    fontSize: '11.5px', fontWeight: '700',
                    color: item === 'SELL ON GLORY' ? '#c97a9a' : '#111',
                    textDecoration: 'none', whiteSpace: 'nowrap',
                    letterSpacing: '0.04em',
                    borderBottom: activeDrop === item ? '2px solid #111' : '2px solid transparent',
                    transition: 'border-color 0.15s',
                    fontFamily: "'Inter', sans-serif"
                  }}
                >
                  {item}
                  {megaMenus[item] && <FiChevronDown size={12} />}
                </Link>

                {megaMenus[item] && activeDrop === item && (
                  <div style={{
                    position: 'fixed', left: 0, right: 0,
                    top: '114px',
                    background: '#fff',
                    borderTop: '2px solid #111',
                    borderBottom: '1px solid #e5e5e5',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
                    zIndex: 998, padding: '40px',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr 280px',
                    gap: '40px'
                  }}>
                    {megaMenus[item].cols.map((col, i) => (
                      <div key={i}>
                        <div style={{
                          fontSize: '11px', fontWeight: '800',
                          color: '#111', letterSpacing: '0.12em',
                          marginBottom: '16px', borderBottom: '1px solid #f0f0f0',
                          paddingBottom: '8px'
                        }}>
                          {col.title}
                        </div>
                        {col.links.map(link => (
                          <Link
                            key={link}
                            to={getMegaMenuPath(item, link)}
                            style={{
                              display: 'block', fontSize: '14px',
                              fontWeight: '500', color: '#333',
                              textDecoration: 'none', padding: '6px 0',
                              fontFamily: "'Inter', sans-serif"
                            }}
                          >
                            {link}
                          </Link>
                        ))}
                      </div>
                    ))}

                    <div style={{
                      background: '#fafaf9',
                      borderRadius: '8px', padding: '24px',
                      display: 'flex', flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}>
                      <div>
                        <div style={{
                          fontSize: '10px', fontWeight: '700',
                          color: '#c97a9a', letterSpacing: '0.15em',
                          marginBottom: '8px'
                        }}>
                          FEATURED
                        </div>
                        <div style={{
                          fontSize: '20px', fontWeight: '800',
                          color: '#111', lineHeight: '1.2',
                          marginBottom: '8px'
                        }}>
                          {megaMenus[item].featured.title}
                        </div>
                        <div style={{ fontSize: '13px', color: '#666', lineHeight: '1.6' }}>
                          {megaMenus[item].featured.sub}
                        </div>
                      </div>
                        <Link
                          className='glory-mega-shop'
                          data-label='SHOP NOW ->'
                          to={megaMenus[item].featured.link}
                        style={{
                          display: 'inline-block', marginTop: '20px',
                          background: '#111', color: '#fff',
                          padding: '12px 20px', fontSize: '11px',
                          fontWeight: '700', textDecoration: 'none',
                          letterSpacing: '0.06em'
                        }}
                      >
                        SHOP NOW →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </nav>

      {/* MOBILE DRAWER */}
      {isMobile && drawerOpen && (
        <>
          <div
            onClick={() => setDrawerOpen(false)}
            style={{
              position: 'fixed', inset: 0,
              background: 'rgba(17,17,17,0.52)', zIndex: 1998
            }}
          />
          <div className='glory-mobile-drawer' style={{
            position: 'fixed', top: 0, left: 0, height: '100dvh',
            width: '86%', maxWidth: '360px', background: '#fff',
            zIndex: 1999, overflowY: 'auto',
            boxShadow: '2px 0 24px rgba(0,0,0,0.15)',
            animation: 'slideInLeft 0.25s ease'
          }}>
            <div style={{
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', padding: '18px 20px',
              borderBottom: '1px solid #f0f0f0'
            }}>
              <span style={{ fontWeight: '900', fontSize: '19px', letterSpacing: '-0.5px' }}>GLORY.</span>
              <button
                onClick={() => setDrawerOpen(false)}
                aria-label='Close navigation menu'
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: '44px', height: '44px'
                }}
              >
                <FiX size={22} color='#111' />
              </button>
            </div>
            <div style={{ padding: '8px 0' }}>
              {user && (
                <Link
                  to='/messages'
                  onClick={() => setDrawerOpen(false)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 20px',
                    fontSize: '14px', fontWeight: '700', color: '#111', textDecoration: 'none',
                    borderBottom: '1px solid #f5f5f5'
                  }}
                >
                  <FiMessageCircle size={17} /> ARCHIVED CONVERSATIONS
                </Link>
              )}
              <Link
                to='/wishlist'
                onClick={() => setDrawerOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 20px',
                  fontSize: '14px', fontWeight: '700', color: '#111', textDecoration: 'none',
                  borderBottom: '1px solid #f5f5f5'
                }}
              >
                <FiHeart size={17} /> SAVED {wishlistCount > 0 ? `(${wishlistCount})` : ''}
              </Link>
              {navItems.map(item => {
                const productLinks = megaProductTypes[item]
                const departmentIsOpen = mobileDepartmentOpen === item

                if (!productLinks) {
                  return (
                    <Link
                      key={item}
                      to={getNavPath(item)}
                      onClick={() => setDrawerOpen(false)}
                      style={{
                        display: 'block', padding: '14px 20px',
                        fontSize: '14px', fontWeight: '700',
                        color: item === 'SELL ON GLORY' ? '#c97a9a' : '#111',
                        textDecoration: 'none',
                        borderBottom: '1px solid #f5f5f5',
                        letterSpacing: '0.02em'
                      }}
                    >
                      {item}
                    </Link>
                  )
                }

                return (
                  <div key={item} style={{ borderBottom: '1px solid #f5f5f5' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <Link
                        to={getNavPath(item)}
                        onClick={() => setDrawerOpen(false)}
                        style={{
                          flex: 1, padding: '14px 20px',
                          fontSize: '14px', fontWeight: '700', color: '#111',
                          textDecoration: 'none', letterSpacing: '0.02em'
                        }}
                      >
                        {item}
                      </Link>
                      <button
                        type='button'
                        onClick={() => setMobileDepartmentOpen(departmentIsOpen ? null : item)}
                        aria-label={`${departmentIsOpen ? 'Hide' : 'Show'} ${item.toLowerCase()} product types`}
                        aria-expanded={departmentIsOpen}
                        style={{
                          width: '48px', height: '48px', border: 'none', background: 'transparent',
                          color: '#111', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                        }}
                      >
                        <FiChevronDown size={18} style={{ transform: departmentIsOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.18s ease' }} />
                      </button>
                    </div>
                    {departmentIsOpen && (
                      <div style={{ padding: '0 20px 12px', display: 'grid', gap: '2px' }}>
                        {Object.entries(productLinks).map(([label]) => (
                          <Link
                            key={label}
                            to={getMegaMenuPath(item, label)}
                            onClick={() => setDrawerOpen(false)}
                            style={{ padding: '9px 0', fontSize: '13px', color: '#4c4547', textDecoration: 'none' }}
                          >
                            {label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            <button
              type='button'
              className='glory-drawer-location'
              aria-haspopup='dialog'
              onClick={() => {
                setDrawerOpen(false)
                setMarketSelectorOpen(true)
              }}
            >
              <span className='glory-market-trigger-flag'><MarketFlag market={market} size={24} /></span>
              <span>
                <strong>{market.name}</strong>
                <small>Prices in {market.currency} - Change marketplace</small>
              </span>
              <FiChevronDown size={16} aria-hidden='true' />
            </button>
          </div>
          <style>{`
            @keyframes slideInLeft {
              from { transform: translateX(-100%); }
              to { transform: translateX(0); }
            }
          `}</style>
        </>
      )}
      <MarketSelector open={marketSelectorOpen} onClose={() => setMarketSelectorOpen(false)} />
    </>
  )
}

export default Navbar
