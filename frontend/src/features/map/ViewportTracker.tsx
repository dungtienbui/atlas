import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import { VIEWPORT_DEBOUNCE_MS, boundsToBbox } from './viewport'

/**
 * Reports the visible map area as a bbox string, once on mount and then each
 * time the map stops moving, after a debounce so dragging or zooming does not
 * call the API continuously (Work Item 00027).
 */
export function ViewportTracker({ onChange }: { onChange: (bbox: string) => void }) {
  const map = useMap()
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    let timer: number | undefined
    const schedule = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => onChangeRef.current(boundsToBbox(map.getBounds())), VIEWPORT_DEBOUNCE_MS)
    }
    schedule()
    map.on('moveend', schedule)
    return () => {
      window.clearTimeout(timer)
      map.off('moveend', schedule)
    }
  }, [map])

  return null
}
