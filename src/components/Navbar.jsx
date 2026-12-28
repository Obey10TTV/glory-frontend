import { Link, useNavigate } from 'react-router'
import { useMarketplaceCart } from '../context/CartContext'
import { useUser } from '../context/UserContext'
import { useState, useEffect, useRef } from 'react'
import { FiUser, FiHeart, FiX, FiChevronDown, FiMenu, FiSearch, FiShoppingBag, FiArrowRight } from 'react-icons/fi'
import { getProductSuggestions } from '../api'
import useIsMobile from '../hooks/useIsMobile'
import { departmentMenus, getDepartmentPath } from '../data/departmentNavigation'
import './NavbarDepartments.css'
import MarketFlag from './MarketFlag'
import MarketSelector from './MarketSelector'
import { useMarket } from '../context/MarketContext'
import { getMarket } from '../data/markets'
import { formatCurrency } from '../utils/currency'
import { getWishlistIds } from '../utils/wishlist'
import { getProductCardImageUrl, getProductReferenceImage } from '../utils/productImage'

const nigeriaMenuPhotos = {
  SKINCARE: 'skin', HAIRCARE: 'hair', MAKEUP: 'makeup', 'NAILS & FEET': 'nails',
  LASHES: 'makeup', JEWELLERY: 'jewellery', 'BODY CARE': 'edit-ritual',
}

const Navbar = () => {
  const { user, logout } = useUser()
  const { totalItems } = useMarketplaceCart()
  const { market, sellerMarket } = useMarket()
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
        const outsideMarket = market.code !== 'NG' && !local.data.items?.length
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

  const navItems = ['NEW IN', 'SKINCARE', 'HAIRCARE', 'MAKEUP', 'NAILS & FEET', 'LASHES', 'BODY CARE', 'FRAGRANCE', 'CANDLES', 'JEWELLERY', 'ABOUT', 'SELL ON GLORY']

  const getNavPath = (item) => {
    if (item === 'FRAGRANCE') return '/fragrance'
    const category = departmentMenus[item]?.category || { CANDLES: 'Scented Candles' }[item]
    if (category) return getDepartmentPath(category)
    return { ABOUT: '/about', 'SELL ON GLORY': '/sell-on-glory' }[item] || '/products'
  }

  const renderDepartment = (item, onSelect) => {
    const { category, groups, pictures } = departmentMenus[item]
    return (
      <>
        <div className='glory-department-groups'>
          {groups.map(({ title, links }) => (
            <div className='glory-department-group' key={title}>
              <p>{title}</p>
              <ul>
                {links.map(([label, type = label, linkCategory, material]) => (
                  <li key={label}>
                    <Link to={getDepartmentPath(linkCategory || category, type, material)} onClick={onSelect}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <Link className='glory-department-all' to={getDepartmentPath(category)} onClick={onSelect}>
            View all <FiArrowRight size={14} aria-hidden='true' />
          </Link>
        </div>
        <div className={'glory-department-pictures' + (pictures.length >= 3 ? ' has-three-pictures' : '')}>
          <p>Explore</p>
          {pictures.map(([label, type, image, material]) => (
            <Link key={label} to={getDepartmentPath(category, type, material)} onClick={onSelect}>
              <img src={'/images/' + image} alt='' width={46} height={46} />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </>
    )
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
            {product.price != null && <b>{formatCurrency(product.price, product.currency || listingMarket.currency, listingMarket.locale)}</b>}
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
        <div className='glory-navbar-main-row'>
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
            {!isMobile && sellerMarket && <span className='glory-currency-badge-label'>{market.name} · {market.currency}</span>}
            {!isMobile && !sellerMarket && (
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
          <div className='glory-navbar-actions'>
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
              >
                <button
                  type='button'
                  className='glory-navbar-action'
                  aria-label='Open account menu'
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen(current => isMobile ? !current : true)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    minWidth: '44px', minHeight: '44px', gap: '6px', cursor: 'pointer'
                  }}
                >
                  <FiUser size={20} aria-hidden='true' />
                  {!isMobile && (
                    <span style={{ fontSize: '12px', fontWeight: '600' }}>
                      {user.name.split(' ')[0]}
                    </span>
                  )}
                </button>
                {menuOpen && (
                  <div style={{
                    position: 'absolute', right: 0, top: '100%',
                    background: '#fff', border: '1px solid #e5e5e5', borderRadius: '8px', overflow: 'hidden',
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
              <Link
                className='glory-navbar-action'
                to='/login'
                aria-label='Sign in'
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  minWidth: '44px', minHeight: '44px', gap: '6px', cursor: 'pointer'
                }}
              >
                <FiUser size={20} aria-hidden='true' />
                {!isMobile && <span style={{ fontSize: '12px', fontWeight: '600' }}>Sign In</span>}
              </Link>
            )}

            <Link className='glory-navbar-cart' to='/cart' aria-label={`Open cart with ${totalItems} ${totalItems === 1 ? 'item' : 'items'}`}>
              <FiShoppingBag size={20} aria-hidden='true' />
              {totalItems > 0 && <span className='glory-nav-count' aria-hidden='true'>{totalItems > 99 ? '99+' : totalItems}</span>}
            </Link>

            {!isMobile && (
              <Link
                className='glory-navbar-action'
                style={{
                  position: 'relative', cursor: 'pointer', minWidth: '44px', minHeight: '44px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
                to='/wishlist'
                aria-label={`Open saved products with ${wishlistCount} items`}
              >
                <FiHeart size={20} aria-hidden='true' />
                {wishlistCount > 0 && <span className='glory-nav-count'>{wishlistCount}</span>}
              </Link>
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
          <div className='glory-navbar-desktop-links'>
            {navItems.map((item, index) => {
              const menu = departmentMenus[item]
              const isOpen = activeDrop === item
              const panelId = `glory-department-${index}`
              return (
                <div
                  key={item}
                  className={'glory-desktop-department' + (menu ? ' has-trigger' : '')}
                  data-open={isOpen}
                  onPointerEnter={event => {
                    if (event.pointerType === 'mouse') setActiveDrop(menu ? item : null)
                  }}
                  onPointerLeave={event => {
                    if (event.pointerType === 'mouse' && !event.currentTarget.contains(document.activeElement)) {
                      setActiveDrop(current => current === item ? null : current)
                    }
                  }}
                  onBlur={event => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                      setActiveDrop(current => current === item ? null : current)
                    }
                  }}
                  onKeyDown={event => {
                    if (isOpen && event.key === 'Escape') {
                      event.currentTarget.querySelector('button')?.focus()
                      setActiveDrop(null)
                    }
                  }}
                >
                  <Link className='glory-department-link' to={getNavPath(item)} onClick={() => setActiveDrop(null)}>
                    {item}
                  </Link>
                  {menu && (
                    <button
                      className='glory-department-trigger'
                      type='button'
                      aria-label={`${item.toLowerCase()} product types`}
                      aria-expanded={isOpen}
                      aria-controls={isOpen ? panelId : undefined}
                      onClick={event => setActiveDrop(event.detail === 0 && isOpen ? null : item)}
                    >
                      <FiChevronDown size={13} aria-hidden='true' />
                    </button>
                  )}
                  {isOpen && menu && (
                    <div
                      className='glory-desktop-department-panel'
                      data-theme={menu.theme}
                      id={panelId}
                    >
                      {renderDepartment(item, () => setActiveDrop(null))}
                      {menu.showNewArrivals ? (
                        <Link
                          className='glory-department-arrivals'
                          to={`${getNavPath(item)}&sort=newest`}
                          onClick={() => setActiveDrop(null)}
                        >
                          <div className='glory-department-photo'>
                            <img src={market.code === 'NG' && nigeriaMenuPhotos[item] ? '/images/home/nigeria/' + nigeriaMenuPhotos[item] + '.webp' : market.code === 'NG' && nigeriaMenuPhotos[item] ? '/images/home/nigeria/' + nigeriaMenuPhotos[item] + '.webp' : '/images/' + menu.editorialImage} alt='' />
                          </div>
                          <span>New arrivals <FiArrowRight size={16} aria-hidden='true' /></span>
                        </Link>
                      ) : (
                        <div className='glory-department-editorial glory-department-photo'>
                          <img src={'/images/' + menu.editorialImage} alt='' />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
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
            position: 'fixed', top: 0, left: 0, height: CSS.supports('height', '100dvh') ? '100dvh' : '100vh',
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
              <Link
                to={`/${market.slug}`}
                onClick={() => setDrawerOpen(false)}
                aria-label={`Glory ${market.name} home`}
                className='glory-drawer-home'
              >
                GLORY.
              </Link>
              <button
                onClick={() => setDrawerOpen(false)}
                className='glory-drawer-close'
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
            {sellerMarket ? <div className='glory-drawer-location'>{market.name} · {market.currency}</div> : <button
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
                <strong>Change country</strong>
                <small>{market.name} · {market.currency}</small>
              </span>
              <FiChevronDown size={16} aria-hidden='true' />
            </button>}
            <div style={{ padding: '8px 0' }}>
              <Link
                to='/wishlist'
                className='glory-drawer-link'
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
                const menu = departmentMenus[item]
                const departmentIsOpen = mobileDepartmentOpen === item

                if (!menu) {
                  return (
                    <Link
                      key={item}
                      className='glory-drawer-link'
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
                        className='glory-drawer-link'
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
                        className='glory-mobile-department-trigger'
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
                      <div className='glory-mobile-department-panel' data-theme={menu.theme}>
                        {renderDepartment(item, () => {
                          setDrawerOpen(false)
                          setMobileDepartmentOpen(null)
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
          <style>{`
            @keyframes slideInLeft {
              from { transform: translateX(-100%); }
              to { transform: translateX(0); }
            }
          `}</style>
        </>
      )}
      <MarketSelector open={!sellerMarket && marketSelectorOpen} onClose={() => setMarketSelectorOpen(false)} />
    </>
  )
}

export default Navbar
