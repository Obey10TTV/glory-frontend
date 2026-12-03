import { useEffect, useState } from 'react'
import { getHomepagePromotions } from '../api'

const noCampaigns = []

export default function useHomepageCampaigns(marketCode) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    getHomepagePromotions({ market: marketCode }, controller.signal)
      .then(({ data }) => {
        if (controller.signal.aborted) return
        const items = Array.isArray(data?.items) ? data.items : noCampaigns
        setResult({
          marketCode,
          items: items.filter(item => item?.listing).map(item => ({ ...item, marketCode }))
        })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult(null)
      })
    return () => controller.abort()
  }, [marketCode])

  return result?.marketCode === marketCode ? result.items : noCampaigns
}
