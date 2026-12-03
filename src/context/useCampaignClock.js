import { useEffect, useState } from 'react'

// Recheck the timestamp when a background tab becomes active again.
export default function useCampaignClock(nextExpiry) {
  const [, setRevision] = useState(0)

  useEffect(() => {
    if (!Number.isFinite(nextExpiry)) return undefined
    const tick = () => setRevision(value => value + 1)
    let timer
    const schedule = () => {
      const remaining = nextExpiry - Date.now()
      if (remaining <= 0) {
        tick()
        return
      }
      timer = setTimeout(schedule, Math.min(remaining, 2_147_483_647))
    }
    timer = setTimeout(schedule, Math.max(0, Math.min(nextExpiry - Date.now(), 2_147_483_647)))
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [nextExpiry])

  return Date.now()
}
