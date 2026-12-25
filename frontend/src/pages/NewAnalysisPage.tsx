import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { AnalysisActions } from '../components/analysis/AnalysisActions'
import { DatasetSelector } from '../components/analysis/DatasetSelector'
import { DocumentPreview } from '../components/analysis/DocumentPreview'
import { DocumentSourceSelector } from '../components/analysis/DocumentSourceSelector'
import { DocumentUpload } from '../components/analysis/DocumentUpload'
import { Card } from '../components/common/Card'
import { SectionHeader } from '../components/common/SectionHeader'
import { useAnalysisStore } from '../stores/analysisStore'

export function NewAnalysisPage() {
  const source = useAnalysisStore((state) => state.source)
  const setSource = useAnalysisStore((state) => state.setSource)
  const document = useAnalysisStore((state) => state.document)
  const sourceSelectorRef = useRef<HTMLFieldSetElement>(null)

  const switchToUpload = () => {
    // The button that triggered this disappears; move focus to the now-selected source option.
    flushSync(() => setSource('upload'))
    sourceSelectorRef.current?.querySelector<HTMLInputElement>('input:checked')?.focus()
  }

  return (
    // Responds to the width actually available to the page (viewport minus sidebar and padding),
    // not the viewport: two columns from 44rem, i.e. 18rem of controls + a usable preview + gap.
    // Controls ~35% on the inline start (right in RTL), preview ~65%; stacked only when narrower.
    <div className="@container">
      <div className="grid items-start gap-6 @min-[44rem]:grid-cols-[minmax(18rem,35fr)_minmax(0,65fr)]">
        <div className="space-y-4">
          <Card as="section" aria-labelledby="document-source-title" className="p-4">
            {/* Supported formats are listed in the dropzone itself, so no description here. */}
            <SectionHeader id="document-source-title" title="מסמך לניתוח" />
            <DocumentSourceSelector ref={sourceSelectorRef} value={source} onChange={setSource} />
            <div className="mt-4">
              {source === 'upload' ? (
                <DocumentUpload />
              ) : (
                <DatasetSelector onSwitchToUpload={switchToUpload} />
              )}
            </div>
          </Card>

          <AnalysisActions />
        </div>

        <DocumentPreview document={source === 'upload' ? document : null} />
      </div>
    </div>
  )
}
