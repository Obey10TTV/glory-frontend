import { useEffect, useState } from 'react'
import Message from '../components/Message'
import { downloadRegionalSellerEvidence, getRegionalSellerQueue, reviewRegionalSellerEvidence } from '../api'
import { ACTIVE_MARKETS } from '../data/markets'

const documentNames = { address: 'Proof of address', business: 'Business evidence', tax: 'Tax registration', insurance: 'Insurance' }

function DocumentReview({ market, seller, document, onSaved }) {
  const [opened, setOpened] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const name = documentNames[document.type] || 'Seller evidence'

  const download = async () => {
    setBusy(true)
    setError('')
    try {
      const { data } = await downloadRegionalSellerEvidence(market, seller.id, document.id)
      const extension = { 'application/pdf': 'pdf', 'image/webp': 'webp' }[data.type]
      if (!extension) throw new Error('Unexpected evidence type')
      const url = URL.createObjectURL(data)
      const link = window.document.createElement('a')
      link.href = url
      link.download = 'seller-evidence.' + extension
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setOpened(true)
    } catch {
      setError('The evidence could not be downloaded.')
    } finally {
      setBusy(false)
    }
  }

  const review = async status => {
    setBusy(true)
    setError('')
    try {
      await reviewRegionalSellerEvidence(market, seller.id, document.id, {
        status, note, ...(confirmed && { confirmedMarketCode: market })
      })
      onSaved()
    } catch (err) {
      setError(err.response?.data?.message || 'The review could not be saved.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className='glory-admin-access-section'>
      <h4>{name}</h4>
      {document.status !== 'pending' ? <p>{document.status === 'approved' ? 'Approved' : 'Changes requested'}</p>
        : !document.available ? <p>Evidence requires a review through the global support team.</p> : (
          <>
            <button type='button' className='glory-secondary-button' disabled={busy} onClick={download}>Download {name.toLowerCase()}</button>
            {opened && (
              <>
                <label>Decision note<input value={note} onChange={event => setNote(event.target.value)} maxLength={500} disabled={busy} /></label>
                {document.type === 'address' && <label><input type='checkbox' checked={confirmed} onChange={event => setConfirmed(event.target.checked)} /> Address is in {ACTIVE_MARKETS[market].name}</label>}
                <div className='glory-admin-access-row'>
                  <button type='button' className='glory-secondary-button' disabled={busy || !note.trim()} onClick={() => review('rejected')}>Request replacement</button>
                  <button type='button' className='glory-btn' disabled={busy || (document.type === 'address' && !confirmed)} onClick={() => review('approved')}>Approve document</button>
                </div>
              </>
            )}
          </>
        )}
      <Message type='error' text={error} />
    </div>
  )
}

export default function RegionalSellerQueue({ market }) {
  const [cursor, setCursor] = useState('')
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  const key = cursor + ':' + revision
  const current = result?.key === key ? result : null

  useEffect(() => {
    const controller = new AbortController()
    getRegionalSellerQueue(market, cursor, controller.signal)
      .then(({ data }) => { if (!controller.signal.aborted) setResult({ ...data, key }) })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ key, error: error.response?.data?.message || 'Unable to load seller reviews.' })
      })
    return () => controller.abort()
  }, [market, cursor, key])

  const refresh = () => setRevision(previous => previous + 1)

  return (
    <section className='glory-dashboard-panel glory-admin-access-panel' aria-label={ACTIVE_MARKETS[market].name + ' seller reviews'}>
      <h2>{ACTIVE_MARKETS[market].name} seller reviews</h2>
      {!current && <p role='status'>Loading pending seller reviews…</p>}
      <Message type='error' text={current?.error} />
      {current?.error && <button type='button' className='glory-secondary-button' onClick={refresh}>Try again</button>}
      {current?.items?.length === 0 && <p>No pending seller reviews on this page.</p>}
      {current?.items?.map(seller => (
        <article className='glory-admin-access-section' key={seller.id}>
          <h3>{seller.brand || 'Unnamed brand'}</h3>
          {seller.documents.map(document => <DocumentReview key={document.id} market={market} seller={seller} document={document} onSaved={refresh} />)}
        </article>
      ))}
      <div className='glory-admin-access-row'>
        {cursor && <button type='button' className='glory-secondary-button' onClick={() => setCursor('')}>First page</button>}
        {current?.next && <button type='button' className='glory-secondary-button' onClick={() => setCursor(current.next)}>Next page</button>}
      </div>
    </section>
  )
}
