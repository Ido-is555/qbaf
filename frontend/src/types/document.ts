export type DocumentFormat = 'pdf' | 'txt' | 'json'

export type DocumentSource = 'upload' | 'dataset'

export type DocumentStatus = 'validating' | 'valid' | 'invalid'

export type DocumentErrorCode =
  | 'unsupported-type'
  | 'mime-mismatch'
  | 'empty-file'
  | 'too-large'
  | 'read-failed'
  | 'invalid-pdf'
  | 'invalid-encoding'
  | 'binary-content'
  | 'empty-text'
  | 'invalid-json'

export interface DocumentFormatConfig {
  label: string
  extensions: readonly string[]
  mimeTypes: readonly string[]
}

/** Content extracted on the client for preview. PDFs are previewed from the File itself. */
export type DocumentContent =
  | { format: 'pdf' }
  | { format: 'txt'; text: string }
  | { format: 'json'; formatted: string }

export interface DocumentError {
  code: DocumentErrorCode
  message: string
}

export type DocumentProcessingResult =
  | { ok: true; content: DocumentContent }
  | { ok: false; error: DocumentError }

export interface SelectedDocument {
  /** Identifies this selection, so results of a replaced file are discarded. */
  id: string
  file: File
  /** Null when the file's type is not supported. */
  format: DocumentFormat | null
  status: DocumentStatus
  content: DocumentContent | null
  error: DocumentError | null
}
