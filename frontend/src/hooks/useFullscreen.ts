import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Fullscreen API wrapper for one element. The browser's own exit gesture (Esc) is tracked through
 * `fullscreenchange`, so `isFullscreen` stays correct however fullscreen ends.
 */
export function useFullscreen<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const isSupported = typeof document !== 'undefined' && document.fullscreenEnabled

  useEffect(() => {
    const element = ref.current
    const handleChange = () =>
      setIsFullscreen(element !== null && document.fullscreenElement === element)
    document.addEventListener('fullscreenchange', handleChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleChange)
      // Never leave the browser in fullscreen for an element that is gone.
      if (element && document.fullscreenElement === element) void document.exitFullscreen()
    }
  }, [])

  const toggle = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen()
    } else {
      // Rejected e.g. when the browser denies the request; the state then simply stays "not fullscreen".
      ref.current?.requestFullscreen().catch(() => undefined)
    }
  }, [])

  return { ref, isFullscreen, isSupported, toggle }
}
