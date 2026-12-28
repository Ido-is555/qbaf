import type { DocumentErrorCode, DocumentFormat, DocumentFormatConfig } from '../types/document'

export const DOCUMENT_FORMATS: Record<DocumentFormat, DocumentFormatConfig> = {
  pdf: { label: 'PDF', extensions: ['.pdf'], mimeTypes: ['application/pdf'] },
  txt: { label: 'טקסט', extensions: ['.txt'], mimeTypes: ['text/plain'] },
  json: { label: 'JSON', extensions: ['.json'], mimeTypes: ['application/json', 'text/json'] },
}

/**
 * MIME types that say nothing about the content. Some browsers and operating systems report
 * these (or nothing) for valid files, so they never cause a rejection; the content checks decide.
 */
export const GENERIC_MIME_TYPES: readonly string[] = ['', 'application/octet-stream']

/** Value for the file input's `accept` attribute. */
export const ACCEPT_ATTRIBUTE = Object.values(DOCUMENT_FORMATS)
  .flatMap((config) => [...config.extensions, ...config.mimeTypes])
  .join(',')

export const SUPPORTED_FORMATS_LABEL = 'PDF, TXT, JSON'

/**
 * PROVISIONAL client-side limit, chosen only to keep in-browser reading and preview responsive.
 * It is NOT a backend limit: replace it once the server's limit is agreed with the team.
 */
export const PROVISIONAL_MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024

/** The PDF header ("%PDF-") may appear anywhere within the first 1024 bytes. */
export const PDF_SIGNATURE = '%PDF-'
export const PDF_SIGNATURE_SEARCH_BYTES = 1024

/** Text and JSON previews show at most this many characters, to keep the page responsive. */
export const PREVIEW_MAX_CHARS = 100_000

export const DOCUMENT_ERROR_MESSAGES: Record<DocumentErrorCode, string> = {
  'unsupported-type': `סוג הקובץ אינו נתמך. ניתן לבחור קובץ ${SUPPORTED_FORMATS_LABEL}.`,
  'mime-mismatch': 'סוג הקובץ שדווח על ידי הדפדפן אינו תואם את סיומת הקובץ.',
  'empty-file': 'הקובץ ריק.',
  'too-large': `הקובץ גדול מהמגבלה הזמנית לקבצים (${PROVISIONAL_MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB).`,
  'read-failed': 'לא ניתן היה לקרוא את הקובץ. נסו לבחור אותו שוב.',
  'invalid-pdf': 'הקובץ אינו נראה כקובץ PDF תקין.',
  'invalid-encoding': 'לא ניתן לפענח את הקובץ כטקסט בקידוד UTF-8.',
  'binary-content': 'הקובץ מכיל תוכן בינארי ואינו נראה כקובץ טקסט.',
  'empty-text': 'הקובץ אינו מכיל טקסט.',
  'invalid-json': 'הקובץ אינו מכיל JSON תקין.',
}
