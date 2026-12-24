import { PreviewTextBlock } from './PreviewTextBlock'

interface TextPreviewProps {
  text: string
}

export function TextPreview({ text }: TextPreviewProps) {
  return <PreviewTextBlock text={text} variant="prose" label="תוכן המסמך" />
}
