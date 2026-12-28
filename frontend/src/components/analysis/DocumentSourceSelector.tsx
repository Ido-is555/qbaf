import type { Ref } from 'react'
import { DOCUMENT_SOURCE_OPTIONS } from '../../constants/analysisConfig'
import type { DocumentSource } from '../../types/document'

interface DocumentSourceSelectorProps {
  value: DocumentSource
  onChange: (source: DocumentSource) => void
  ref?: Ref<HTMLFieldSetElement>
}

/** Segmented control built on native radio inputs, so arrow-key navigation works out of the box. */
export function DocumentSourceSelector({ value, onChange, ref }: DocumentSourceSelectorProps) {
  return (
    <fieldset ref={ref}>
      <legend className="sr-only">מקור המסמך</legend>
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-surface-muted p-1">
        {DOCUMENT_SOURCE_OPTIONS.map(({ value: optionValue, label, icon: Icon }) => (
          <label key={optionValue} className="cursor-pointer">
            <input
              type="radio"
              name="document-source"
              value={optionValue}
              checked={value === optionValue}
              onChange={() => onChange(optionValue)}
              className="peer sr-only"
            />
            <span className="flex h-8 items-center justify-center gap-2 rounded-md text-sm font-medium text-muted transition-colors peer-checked:bg-surface peer-checked:text-primary peer-checked:shadow-card peer-focus-visible:outline-2 peer-focus-visible:outline-accent hover:text-text">
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
