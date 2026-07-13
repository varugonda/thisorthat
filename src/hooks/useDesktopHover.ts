import { useEffect, useState } from 'react'

/** True when the device has real hover (desktop), not touch-primary mobile. */
export function useDesktopHover(): boolean {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const update = () => setEnabled(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  return enabled
}
