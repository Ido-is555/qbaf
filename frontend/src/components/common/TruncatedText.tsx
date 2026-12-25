import { useCallback, useState, type KeyboardEvent } from 'react'
import { cn } from '../../utils/cn'

interface TruncatedTextProps {
  text: string
  className?: string
}

/**
 * Single-line text with an ellipsis. Only when the text is actually cut off does it become
 * focusable and show the full text in a tooltip, on hover or keyboard focus. Escape dismisses it.
 * Screen readers always get the full text, since truncation is visual only.
 */
export function TruncatedText({ text, className }: TruncatedTextProps) {
  const [isTruncated, setIsTruncated] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  // Re-measures whenever the element resizes, e.g. when the layout or the text changes.
  const measureRef = useCallback((element: HTMLElement | null) => {
    if (!element) return
    const observer = new ResizeObserver(() =>
      setIsTruncated(element.scrollWidth > element.clientWidth),
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const showTooltip = isTruncated && isOpen

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && showTooltip) {
      event.stopPropagation()
      setIsOpen(false)
    }
  }

  return (
    <span
      className="relative block min-w-0"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <span
        key={text}
        ref={measureRef}
        dir="auto"
        tabIndex={isTruncated ? 0 : undefined}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
        onKeyDown={handleKeyDown}
        className={cn(
          'block truncate rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          className,
        )}
      >
        {text}
      </span>
      {showTooltip && (
        // Visual aid only: the full text is already the element's accessible content.
        <span
          aria-hidden="true"
          dir="auto"
          className="absolute start-0 bottom-full z-20 mb-1.5 w-max max-w-[min(28rem,80vw)] rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium leading-5 break-all text-white shadow-card"
        >
          {text}
        </span>
      )}
    </span>
  )
}
