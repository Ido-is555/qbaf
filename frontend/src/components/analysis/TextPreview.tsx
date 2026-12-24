import type { TextRange } from '../../utils/sourceReference'
import { PreviewTextBlock } from './PreviewTextBlock'

interface TextPreviewProps {
  text: string
  highlight?: TextRange | null
}

export function TextPreview({ text, highlight }: TextPreviewProps) {
  return <PreviewTextBlock text={text} variant="prose" label="תוכן המסמך" highlight={highlight} />
}
