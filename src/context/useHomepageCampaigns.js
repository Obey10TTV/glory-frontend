import { useEffect, useState } from 'react'
import { getHomepagePromotions, getFragrancePromotions } from '../api'
import useCampaignClock from './useCampaignClock'

const noCampaigns = []
const refreshDelay = 60_000

export default function useHomepageCampaigns(marketCode) {
  return useCampaigns(marketCode, getHomepagePromotions)
}

export function useFragranceCampaigns(marketCode) {
  return useCampaigns(marketCode, getFragrancePromotions)
}

function useCampaigns(marketCode, loadCampaigns) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    let timer

    const refresh = async () => {
      try {
        const { data } = await loadCampaigns({ market: marketCode }, controller.signal)
        if (controller.signal.aborted) return
        const items = Array.isArray(data?.items) ? data.items : noCampaigns
        setResult({
          marketCode,
          items: items.filter(item => item?.listing).map(item => ({
            ...item, marketCode, expiry: item.endsAt ? Date.parse(item.endsAt) : Infinity,
          })),
        })
      } catch {
        // An interrupted refresh must not erase campaigns with time remaining.
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, refreshDelay)
      }
    }

    refresh()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [marketCode, loadCampaigns])

  const items = result?.marketCode === marketCode ? result.items : noCampaigns
  const now = Date.now()
  const nextExpiry = Math.min(...items.filter(item => item.expiry > now).map(item => item.expiry))
  const currentTime = useCampaignClock(nextExpiry)
  return items.filter(item => item.expiry > currentTime)
}
