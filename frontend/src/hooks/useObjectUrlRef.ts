import { useCallback } from 'react'

type UrlAttribute = 'data' | 'href' | 'src'

/**
 * Returns a callback ref that points an element's attribute at an object URL for `blob`.
 * The URL is created when the element mounts and revoked when it unmounts or the blob changes,
 * so it never outlives the element that uses it and is never kept in state.
 */
export function useObjectUrlRef<T extends HTMLElement>(blob: Blob, attribute: UrlAttribute) {
  return useCallback(
    (element: T | null) => {
      if (!element) return
      const url = URL.createObjectURL(blob)
      element.setAttribute(attribute, url)
      return () => URL.revokeObjectURL(url)
    },
    [blob, attribute],
  )
}
