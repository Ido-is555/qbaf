import { PreviewTextBlock } from './PreviewTextBlock'

interface JsonPreviewProps {
  /** Pretty-printed JSON. Shown as-is; no schema is assumed. */
  formatted: string
}

export function JsonPreview({ formatted }: JsonPreviewProps) {
  return <PreviewTextBlock text={formatted} variant="code" label="תוכן קובץ ה-JSON" />
}
