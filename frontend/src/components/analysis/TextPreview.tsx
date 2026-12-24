import { PreviewTextBlock } from './PreviewTextBlock'

export function TextPreview({ text }: { text: string }) {
  return <PreviewTextBlock text={text} variant="prose" label="תוכן המסמך" />
}
