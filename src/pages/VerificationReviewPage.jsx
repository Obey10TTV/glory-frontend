import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { getRegionalOperations, getVerificationMarkets, getVerificationQueue } from '../api'
import { useUser } from '../context/UserContext'
import { ACTIVE_MARKETS } from '../data/markets'

const statusLabels = { pending: 'Pending', verified: 'Verified', rejected: 'Rejected' }

export default function VerificationReviewPage() {
  const { logout } = useUser()
  const navigate = useNavigate()
  const [access, setAccess] = useState(null)
  const [market, setMarket] = useState('')
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(1)
  const [queue, setQueue] = useState(null)
  const key = `${market}:${status}:${page}`
  const current = queue?.key === key ? queue : null

  useEffect(() => {
    const controller = new AbortController()
    getVerificationMarkets(controller.signal)
      .then(({ data }) => {
        if (controller.signal.aborted) return
        setAccess(data)
        setMarket(data.markets[0] || '')
      })
      .catch(async error => {
        if (controller.signal.aborted) return
        if (error.response?.status === 403) {
          const operations = await getRegionalOperations(controller.signal).catch(() => null)
          if (controller.signal.aborted) return
          if (operations?.data.markets?.length || operations?.data.sellerMarkets?.length) {
            navigate('/admin/regional-operations', { replace: true })
            return
          }
        }
        setAccess({ error: error.response?.data?.message || 'Unable to load verification access.' })
      })
    return () => controller.abort()
  }, [navigate])

  useEffect(() => {
    if (!market) return undefined
    const controller = new AbortController()
    getVerificationQueue(market, { status, page }, controller.signal)
      .then(({ data }) => {
        if (!controller.signal.aborted) setQueue({ ...data, key })
      })
      .catch(error => {
        if (!controller.signal.aborted) setQueue({ key, error: error.response?.data?.message || 'Unable to load verification records.' })
      })
    return () => controller.abort()
  }, [market, status, page, key])

  const signOut = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <main className='glory-container glory-dashboard-container'>
      <header className='glory-dashboard-header'>
        <div><h1>Verification workspace</h1><p>Review queue summary for your assigned markets.</p></div>
        <button className='glory-secondary-button' type='button' onClick={signOut}>Sign out</button>
      </header>
      {!access && <p role='status'>Checking verification access…</p>}
      {access?.error && <p role='alert'>{access.error} <Link to='/account?tab=security'>Account security</Link></p>}

      {market && (
        <section className='glory-dashboard-panel' aria-label='Seller verification queue'>
          <div className='glory-admin-toolbar'>
            <label>Market
              <select value={market} onChange={event => { setMarket(event.target.value); setPage(1) }}>
                {access.markets.map(code => <option key={code} value={code}>{ACTIVE_MARKETS[code]?.name || code}</option>)}
              </select>
            </label>
            <label>Status
              <select value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
          {!current && <p className='glory-admin-empty' role='status'>Loading verification records…</p>}
          {current?.error && <p className='glory-admin-empty' role='alert'>{current.error}</p>}
          {current?.items?.length === 0 && <p className='glory-admin-empty'>No sellers match this queue.</p>}
          {current?.items?.length > 0 && (
            <div className='glory-table-wrap'>
              <table className='glory-dashboard-table'>
                <thead><tr><th scope='col'>Brand</th><th scope='col'>Status</th><th scope='col'>Submitted</th></tr></thead>
                <tbody>{current.items.map(seller => (
                  <tr key={seller.id}>
                    <td>{seller.brand || 'Unnamed brand'}</td>
                    <td>{statusLabels[seller.status]}</td>
                    <td>{seller.submittedAt ? new Date(seller.submittedAt).toLocaleDateString() : 'Date unavailable'}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {current && !current.error && (page > 1 || current.hasNextPage) && (
            <nav className='glory-admin-toolbar' aria-label='Verification queue pages'>
              <button className='glory-secondary-button' type='button' disabled={page === 1} onClick={() => setPage(previous => previous - 1)}>Previous</button>
              <span>Page {page}</span>
              <button className='glory-secondary-button' type='button' disabled={!current.hasNextPage} onClick={() => setPage(previous => previous + 1)}>Next</button>
            </nav>
          )}
        </section>
      )}
    </main>
  )
}
