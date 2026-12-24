import { useEffect, useState } from 'react'
import { getRegionalSummary } from '../api'
import { getMarket } from '../data/markets'
import { formatCurrency } from '../utils/currency'
import './RegionalSummary.css'

export default function RegionalSummary() {
  const [summary, setSummary] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    getRegionalSummary(controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) setSummary(data)
    }).catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [])

  if (failed) return <p role='alert'>Regional totals are unavailable. Refresh to retry.</p>
  if (!summary) return <p role='status'>Loading regional totals…</p>
  return (
    <section className='glory-regional-summary'>
      <h2>Marketplace sales</h2>
      <div className='glory-regional-summary-grid'>
        {Object.entries(summary.salesByMarket).map(([code, sales]) => (
          <article key={code}>
            <h3>{getMarket(code).name} · {sales.currency}</h3>
            <strong>{formatCurrency(sales.totalRevenue, sales.currency)}</strong>
            <p>Platform fees {formatCurrency(sales.platformFeesCollectedPence / 100, sales.currency)}</p>
          </article>
        ))}
      </div>
      {summary.staff && <>
        <h2>Regional admin activity · Last 30 days</h2>
        {summary.staff.length === 0 && <p>No active regional assignments.</p>}
        {summary.staff.map((person, index) => (
          <article key={index}>
            <h3>{person.name} · {getMarket(person.marketCode).name}</h3>
            <p>{person.role.replaceAll('_', ' ')} · Access until {new Date(person.expiresAt).toLocaleDateString('en-GB')}</p>
            {person.role === 'regional_manager' && <p>{person.approved} documents approved · {person.rejected} rejected · {person.verified} sellers verified</p>}
            {person.role === 'regional_approver' && <p>{person.decisions} regional decisions</p>}
          </article>
        ))}
      </>}
    </section>
  )
}
