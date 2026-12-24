import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useUser } from '../context/UserContext'
import Message from '../components/Message'
import RegionalSellerQueue from './RegionalSellerQueue'
import RegionalSummary from '../components/RegionalSummary'
import { getRegionalOperations, updateRegionalRequirement } from '../api'
import './AdminAccessPage.css'

const labels = {
  not_started: 'Not started',
  submitted: 'Awaiting review',
  changes_requested: 'Changes requested',
  verified: 'Verified'
}

function Requirement({ market, item, onUpdated }) {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const managing = market.roles.includes('regional_manager') && ['not_started', 'changes_requested'].includes(item.status)
  const reviewing = market.roles.includes('regional_approver') && item.status === 'submitted'
  const inputId = market.code + '-' + item.key

  const submit = async event => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await updateRegionalRequirement(market.code, item.key, {
        action: event.nativeEvent.submitter?.value || (managing ? 'submit' : 'request_changes'),
        revision: item.revision,
        ...(managing ? { reference: value } : { note: value })
      })
      setValue('')
      onUpdated()
    } catch (err) {
      setError(err.response?.data?.message || 'The update could not be saved. Refresh before trying again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className='glory-admin-access-section' aria-labelledby={inputId + '-title'}>
      <h3 id={inputId + '-title'}>{item.label}</h3>
      <p>{labels[item.status]}</p>
      {item.reference && <p>Private record reference · {item.reference}</p>}
      {item.reviewNote && <p>Review note · {item.reviewNote}</p>}
      {(managing || reviewing) && (
        <form onSubmit={submit}>
          <label htmlFor={inputId}>{managing ? 'Private record reference' : 'Decision reason'}</label>
          <div className='glory-admin-access-row'>
            <input id={inputId} value={value} onChange={event => setValue(event.target.value)}
              placeholder={managing ? 'NG-REG-001' : undefined} required disabled={busy} maxLength={managing ? 120 : 500} />
            {managing ? (
              <button type='submit' className='glory-btn' value='submit' disabled={busy}>Submit for review</button>
            ) : (
              <>
                <button type='submit' className='glory-secondary-button' value='request_changes' disabled={busy}>Request changes</button>
                <button type='submit' className='glory-btn' value='approve' disabled={busy}>Approve requirement</button>
              </>
            )}
          </div>
        </form>
      )}
      <Message type='error' text={error} />
    </section>
  )
}

export default function RegionalOperationsPage() {
  const { logout } = useUser()
  const navigate = useNavigate()
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    getRegionalOperations(controller.signal)
      .then(({ data }) => { if (!controller.signal.aborted) setResult({ ...data, version }) })
      .catch(error => {
        if (!controller.signal.aborted) setResult({
          error: error.response?.data?.message || 'Regional operations could not load.', version
        })
      })
    return () => controller.abort()
  }, [version])

  const refresh = () => setVersion(previous => previous + 1)
  return (
    <main className='glory-container glory-admin-access'>
      <div className='glory-admin-access-row'>
        <Link to='/account?tab=security'>Account security</Link>
        <Link to='/admin/verification'>Seller verification</Link>
        <button className='glory-secondary-button' type='button' onClick={async () => {
          await logout()
          navigate('/login', { replace: true })
        }}>Sign out</button>
      </div>
      <h1>Regional operations</h1>
      {result?.version !== version && <p role='status'>Loading regional operations…</p>}
      <Message type='error' text={result?.error} />
      {result?.error && <button type='button' className='glory-secondary-button' onClick={refresh}>Try again</button>}
      {result?.sellerMarkets?.length > 0 && <RegionalSummary />}
      {result?.sellerMarkets?.map(market => <RegionalSellerQueue key={market} market={market} />)}
      {result?.markets?.map(market => (
        <section key={market.code} className='glory-dashboard-panel glory-admin-access-panel' aria-label={market.name}>
          <h2>{market.name}</h2>
          <p>{market.status === 'open' ? 'Open' : 'Pre-launch'} · {market.currency} · {market.requirements.filter(item => item.status === 'verified').length} of {market.requirements.length} requirements verified</p>
          {market.roles.includes('regional_manager') && <p>Use a private record reference from your approved evidence workspace. Keep originals and personal details in that workspace.</p>}
          {market.requirements.map(item => <Requirement key={item.key + ':' + item.revision} market={market} item={item} onUpdated={refresh} />)}
        </section>
      ))}
    </main>
  )
}
