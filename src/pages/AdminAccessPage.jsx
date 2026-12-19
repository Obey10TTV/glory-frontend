import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Message from '../components/Message'
import { findAdminAccessAccount, getAdminAccessCapability, updateAdminAccess } from '../api'
import { ACTIVE_MARKETS, getComingSoonMarket } from '../data/markets'
import './AdminAccessPage.css'

const getError = (error, fallback) => error.response?.data?.message || fallback
const marketName = code => ACTIVE_MARKETS[code]?.name || (code === 'NG' ? getComingSoonMarket('nigeria').name : code)
const reviewerRole = 'verification_reviewer'
const roleNames = { verification_reviewer: 'Verification reviewer', regional_manager: 'Regional manager', regional_approver: 'Independent approver' }
const isActive = grant => !grant.revokedAt && new Date(grant.expiresAt) > new Date()

export default function AdminAccessPage() {
  const [allowed, setAllowed] = useState(null)
  const [email, setEmail] = useState('')
  const [account, setAccount] = useState(null)
  const [market, setMarket] = useState('GB')
  const [role, setRole] = useState(reviewerRole)
  const [days, setDays] = useState(30)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    getAdminAccessCapability(controller.signal)
      .then(({ data }) => setAllowed(data.canManage))
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(getError(err, 'Unable to check access.'))
          setAllowed(false)
        }
      })
    return () => controller.abort()
  }, [])

  const lookup = async event => {
    event.preventDefault()
    setBusy(true)
    setAccount(null)
    setError('')
    setNotice('')
    try {
      const { data } = await findAdminAccessAccount(email)
      setAccount(data)
    } catch (err) {
      setError(getError(err, 'Unable to find that Glory account.'))
    } finally {
      setBusy(false)
    }
  }

  const change = async (scope, grant, targetMarket = market, targetRole = role) => {
    const label = scope === 'global' ? 'global Admin access' : marketName(targetMarket) + ' ' + roleNames[targetRole] + ' access'
    if (!window.confirm((grant ? 'Grant ' : 'Revoke ') + label + ' for ' + account.email + '?')) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { data } = await updateAdminAccess(scope, grant, {
        email: account.email, market: targetMarket, days,
        ...(targetRole !== reviewerRole && { role: targetRole })
      })
      setNotice(data.message)
      const refresh = await findAdminAccessAccount(account.email)
      setAccount(refresh.data)
    } catch (err) {
      setError(getError(err, 'Access could not be refreshed. Look up the account before trying again.'))
    } finally {
      setBusy(false)
    }
  }

  const eligible = account?.emailVerified && account.mfaEnabled && !account.superAdmin
  return (
    <main className='glory-container glory-admin-access'>
      <Link to='/admin'>Back to Admin Dashboard</Link>
      <h1>Admin access</h1>
      {allowed && <Link to='/admin/regional-operations'>Regional operations overview</Link>}
      {!error && allowed === false && <Message type='error' text='Only a Super Admin signed in with two-factor authentication can manage access.' />}
      {allowed === null && <p role='status'>Checking admin access…</p>}
      <Message type='error' text={error} />
      <Message type='success' text={notice} />
      {allowed && (
        <>
          <form className='glory-dashboard-panel glory-admin-access-panel' onSubmit={lookup}>
            <h2>Find an account</h2>
            <label htmlFor='admin-access-email'>Glory account email</label>
            <div className='glory-admin-access-row'>
              <input id='admin-access-email' type='email' value={email} required maxLength={254}
                onChange={event => { setEmail(event.target.value); setAccount(null); setNotice('') }} disabled={busy} />
              <button className='glory-btn' type='submit' disabled={busy}>Find account</button>
            </div>
          </form>

          {account && (
            <section className='glory-dashboard-panel glory-admin-access-panel' aria-label='Access assignments'>
              <h2>{account.email}</h2>
              {!eligible && !account.superAdmin && <Message text='Verify the account email and enable two-factor authentication before granting access.' />}
              {account.superAdmin && <Message text='This account is a Super Admin.' />}
              {!account.superAdmin && !account.dedicatedReviewer && (
                <div className='glory-admin-access-section'>
                  <h3>Global Admin</h3>
                  <button type='button' className='glory-secondary-button' disabled={busy || (!account.admin && !eligible)}
                    onClick={() => change('global', !account.admin)}>{account.admin ? 'Revoke global Admin' : 'Grant global Admin'}</button>
                </div>
              )}
              {!account.admin && !account.superAdmin && !account.seller && (
                <div className='glory-admin-access-section'>
                  <h3>Regional access</h3>
                  <p>Use a dedicated account. Managers handle seller evidence in assigned open markets or prepare Nigeria for launch. Independent approvers review Nigeria’s readiness work.</p>
                  <div className='glory-admin-access-row'>
                    <label>Role<select value={role} onChange={event => {
                      setRole(event.target.value)
                      setMarket(event.target.value === reviewerRole ? 'GB' : 'NG')
                    }}>
                      {Object.entries(roleNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                    </select></label>
                    <label>Market<select value={market} onChange={event => setMarket(event.target.value)}>
                      {role !== 'regional_approver' && Object.values(ACTIVE_MARKETS).map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
                      {role !== reviewerRole && <option value='NG'>Nigeria</option>}
                    </select></label>
                    <label>Duration<select value={days} onChange={event => setDays(Number(event.target.value))}>
                      {[7, 30, 90].map(duration => <option key={duration} value={duration}>{duration} days</option>)}
                    </select></label>
                    <button type='button' className='glory-btn' disabled={busy || !eligible} onClick={() => change('regional', true)}>
                      {account.assignments.some(grant => grant.marketCode === market && (grant.role || reviewerRole) === role && isActive(grant)) ? 'Renew access' : 'Grant regional access'}
                    </button>
                  </div>
                  {account.assignments.length > 0 && <ul className='glory-admin-access-grants'>
                    {account.assignments.map(grant => (
                      <li key={grant.marketCode + ':' + (grant.role || reviewerRole)}>
                        <span><strong>{marketName(grant.marketCode)}</strong> · {grant.role && grant.role !== reviewerRole && roleNames[grant.role] + ' · '}{grant.revokedAt ? 'Revoked' : isActive(grant) ? 'Expires ' + new Date(grant.expiresAt).toLocaleDateString() : 'Expired'}</span>
                        {isActive(grant) && <button type='button' className='glory-secondary-button' disabled={busy}
                          onClick={() => change('regional', false, grant.marketCode, grant.role || reviewerRole)}>Revoke {marketName(grant.marketCode)} access</button>}
                      </li>
                    ))}
                  </ul>}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </main>
  )
}
