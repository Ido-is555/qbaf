import { useCallback } from 'react'
import { useAnalysisStore } from '../stores/analysisStore'
import { processDocument } from '../utils/documentProcessing'
import { detectFormat } from '../utils/documentValidation'

/**
 * Document selection workflow: choosing, replacing and removing the draft's document.
 * State lives in the analysis store; this hook only orchestrates validation.
 */
export function useDocumentUpload() {
  const beginDocument = useAnalysisStore((state) => state.beginDocument)
  const resolveDocument = useAnalysisStore((state) => state.resolveDocument)
  const clearDocument = useAnalysisStore((state) => state.clearDocument)

  const selectFile = useCallback(
    async (file: File) => {
      const id = beginDocument(file, detectFormat(file.name))
      const result = await processDocument(file)
      // Ignored by the store if another file was selected, or the document removed, meanwhile.
      resolveDocument(id, result)
    },
    [beginDocument, resolveDocument],
  )

  return { selectFile, removeDocument: clearDocument }
}
