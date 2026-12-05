import { useState } from 'react'
import { replaceCampaignCreative, uploadPromotionHeroMedia, uploadPromotionMedia, uploadSellerBanner } from '../api'

const imageTypes = 'image/jpeg,image/png,image/webp'
const videoTypes = 'video/mp4,video/webm'
export const campaignMediaTypes = placement => placement === 'homepage_hero'
  ? `${imageTypes},${videoTypes}` : placement === 'homepage_featured' ? imageTypes : videoTypes

export const uploadCampaignMedia = (placement, file) => {
  const form = new FormData()
  form.append('media', file)
  if (placement === 'homepage_featured') return uploadSellerBanner(placement, form)
  return placement === 'homepage_hero' ? uploadPromotionHeroMedia(form) : uploadPromotionMedia(form)
}

export const CampaignMediaPreview = ({ placement, url, type }) => (
  <div className={`glory-campaign-preview is-${placement}`}>
    {type === 'video'
      ? <video src={url} muted controls playsInline preload='metadata' />
      : <img src={url} alt='Campaign image preview' />}
  </div>
)

export default function CampaignImageEditor({ campaign, onSubmitted }) {
  const { placement } = campaign
  const [media, setMedia] = useState(null)
  const [accepted, setAccepted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const pending = campaign.creativeReplacement?.url

  const upload = async event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    setMedia(null)
    setAccepted(false)
    try {
      const { data } = await uploadCampaignMedia(placement, file)
      setMedia(data)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not upload the replacement.')
    } finally {
      setBusy(false)
    }
  }

  const submit = async () => {
    setBusy(true)
    setError('')
    try {
      await replaceCampaignCreative(campaign._id, { ...media, safetyDeclaration: accepted })
      setSubmitted(true)
      await onSubmitted().catch(() => undefined)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit the replacement.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <fieldset className='glory-video-campaign-form'>
      <legend>{campaign.label || 'Booked campaign'}{campaign.listing?.name && ` · ${campaign.listing.name}`}</legend>
      {pending || submitted ? <p role='status'>Replacement in review. The current creative stays in place until approval.</p> : <>
        {campaign.creativeReplacementFeedback && <p>{campaign.creativeReplacementFeedback}</p>}
        <label className='glory-campaign-file'>
          <span>Replace campaign {placement === 'homepage_video' ? 'video' : 'creative'}</span>
          <input type='file' accept={campaignMediaTypes(placement)} disabled={busy} onChange={upload} />
        </label>
        {placement !== 'homepage_video' && <p>Use a 16:9 image and keep key details near the centre. Other ad placements may crop the edges.</p>}
        {media && <>
          <CampaignMediaPreview placement={placement} url={media.url} type={media.mediaType} />
          <label className='glory-creative-safety-declaration'>
            <input type='checkbox' checked={accepted} onChange={event => setAccepted(event.target.checked)} />
            <span>I have permission to use this media and it meets Glory’s advertising terms.</span>
          </label>
          <button className='glory-secondary-button' type='button' disabled={busy || !accepted} onClick={submit}>Submit replacement</button>
        </>}
        {busy && <p role='status'>Working…</p>}
        {error && <p role='alert'>{error}</p>}
      </>}
    </fieldset>
  )
}
