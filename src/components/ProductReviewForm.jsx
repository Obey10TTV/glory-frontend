import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { FiStar } from 'react-icons/fi'
import { getMyReview, submitProductReview, withdrawProductReview } from '../api'

export default function ProductReviewForm({ product, user, onWithdraw }) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [mine, setMine] = useState(null)
  const [busy, setBusy] = useState(false)
  const [checking, setChecking] = useState(Boolean(user))
  const [error, setError] = useState('')
  const preview = Boolean(product.catalogueReferenceId)
  const ownListing = user && String(product.seller?._id || product.seller) === String(user._id)

  useEffect(() => {
    if (!user || preview || ownListing) return
    setChecking(true)
    let active = true
    getMyReview(product._id).then(({ data }) => {
      if (active) setMine(data?.status ? data : null)
    }).catch(() => {
      if (active) setError('Could not load your review. Please try again.')
    }).finally(() => { if (active) setChecking(false) })
    return () => { active = false }
  }, [product._id, user?._id, preview, ownListing])

  const submit = async event => {
    event.preventDefault()
    if (busy || (!mine && !rating)) return
    setBusy(true)
    setError('')
    try {
      if (mine) {
        await withdrawProductReview(mine._id)
        onWithdraw(mine._id)
        setMine({ ...mine, status: 'removed' })
      } else {
        const { data } = await submitProductReview(product._id, { rating, comment: comment.trim() })
        setMine(data)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save your review. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const statuses = {
    pending: 'Awaiting moderation', published: 'Published', rejected: 'Declined', removed: 'Removed'
  }
  return (
    <form className='glory-review-form' onSubmit={submit}>
      <h2>{mine ? 'Your review' : 'Rate this product'}</h2>
      {preview ? <p>Reviews are available on seller listings.</p>
        : !user ? <Link to='/login' state={{ from: '/products/' + product._id }}>Sign in to leave a review</Link>
        : ownListing ? <p>You can see customer reviews here.</p>
        : user.isEmailVerified === false ? <p>Verify your email to leave a review.</p>
        : checking ? <p role='status'>Checking your reviews…</p>
        : mine ? <>
          <p role='status'>{mine.rating} out of 5 stars · {statuses[mine.status]}</p>
          {mine.comment && <p>{mine.comment}</p>}
          {mine._id && ['published', 'pending'].includes(mine.status) &&
            <button type='submit' disabled={busy} className='glory-review-submit'>Withdraw review</button>}
        </> : <>
          <p>Share your experience with this product. Glory checks all reviews before publication.</p>
          <fieldset disabled={busy}>
            <legend>Your rating</legend>
            <div className='glory-review-stars'>
              {[1, 2, 3, 4, 5].map(value => (
                <button type='button' key={value} aria-label={value + (value === 1 ? ' star' : ' stars')}
                  aria-pressed={rating === value} onClick={() => setRating(value)}>
                  <FiStar size={24} fill={value <= rating ? 'currentColor' : 'none'} />
                </button>
              ))}
            </div>
          </fieldset>
          <label><span>Comment (optional)</span>
            <textarea value={comment} maxLength={1000} onChange={event => setComment(event.target.value)}
              placeholder='What was your experience?' disabled={busy} />
          </label>
          <button className='glory-review-submit' disabled={busy || !rating} type='submit'>
            {busy ? 'Submitting…' : 'Submit review'}
          </button>
        </>}
      {error && <p role='alert'>{error}</p>}
      <p><Link to='/reviews-policy'>Reviews policy</Link></p>
    </form>
  )
}
