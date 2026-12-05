import { useEffect, useState } from 'react'
import { getUkSellerTaxStatus, saveUkSellerTaxNumber } from '../api'

export default function UkSellerTaxField() {
  const [status, setStatus] = useState(null)
  const [number, setNumber] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getUkSellerTaxStatus()
      .then(({ data }) => { if (active) setStatus(data) })
      .catch(err => {
        if (active) {
          setStatus({ enabled: false })
          setError(err.response?.data?.message || 'Tax details are temporarily unavailable.')
        }
      })
    return () => { active = false }
  }, [])

  const save = async event => {
    event.preventDefault()
    if (!status?.enabled || !number.trim()) return
    setSaving(true)
    setError('')
    try {
      const { data } = await saveUkSellerTaxNumber(number)
      setStatus(data)
      setNumber('')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save your National Insurance number.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className='glory-uk-seller-tax' onSubmit={save} autoComplete='off'>
      <label htmlFor='uk-national-insurance'>National Insurance number</label>
      <p id='uk-national-insurance-help'>
        {status?.enabled
          ? 'Private tax details for individual UK sellers. Enter two letters, six digits and a final letter.'
          : status === null ? 'Checking availability…' : 'Glory is currently accepting business evidence without a National Insurance number.'}
      </p>
      <div>
        <input id='uk-national-insurance' type='password' maxLength={16}
          autoComplete='off' spellCheck={false} value={number} aria-describedby='uk-national-insurance-help'
          onChange={event => setNumber(event.target.value)} disabled={saving || !status?.enabled} />
        {status?.enabled && <button type='submit' className='glory-secondary-button' disabled={saving || !number.trim()}>
          {saving ? 'Saving…' : status.saved ? 'Update number' : 'Save number'}
        </button>}
      </div>
      {status?.saved && <p role='status'>National Insurance number saved securely.</p>}
      {error && <p role='alert'>{error}</p>}
    </form>
  )
}
