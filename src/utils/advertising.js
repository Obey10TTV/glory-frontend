import { ACTIVE_MARKETS } from '../data/markets'

export const readAdvertisingSelection = (params) => {
  const campaign = params.get('campaign')
  if (!campaign || !/^[a-z0-9_]{1,60}$/.test(campaign)) return null
  const market = params.get('market')?.toUpperCase()
  return { campaign, market: market === 'NG' || Object.prototype.hasOwnProperty.call(ACTIVE_MARKETS, market) ? market : undefined }
}

export const advertisingSelectionParams = ({ campaign, market }) => new URLSearchParams({
  campaign,
  ...(market && { market })
})

export const advertisingBuilderPath = (selection) => (
  selection ? `/seller/storefront-builder?${advertisingSelectionParams(selection)}` : '/seller/storefront-builder'
)

export const sellerSetupPath = (selection, builder = false) => {
  const params = selection ? advertisingSelectionParams(selection) : new URLSearchParams()
  if (builder) params.set('builder', '1')
  return params.toString() ? '/seller/setup?' + params : '/seller/setup'
}
