import {
  DOCUMENT_FORMATS,
  GENERIC_MIME_TYPES,
  PDF_SIGNATURE,
  PROVISIONAL_MAX_FILE_SIZE_BYTES,
} from '../constants/documentConfig'
import type { DocumentErrorCode, DocumentFormat } from '../types/document'

/*
 * Client-side checks only. They catch common mistakes early (wrong file, empty file, broken JSON)
 * but do not guarantee a document's integrity or safety; the server must validate again.
 */

type CheckResult<T> = { ok: true; value: T } | { ok: false; code: DocumentErrorCode }

const FORMATS = Object.keys(DOCUMENT_FORMATS) as DocumentFormat[]

export function getFileExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.')
  return dotIndex > 0 ? fileName.slice(dotIndex).toLowerCase() : ''
}

/** Determines the format from the file extension. */
export function detectFormat(fileName: string): DocumentFormat | null {
  const extension = getFileExtension(fileName)
  return FORMATS.find((format) => DOCUMENT_FORMATS[format].extensions.includes(extension)) ?? null
}

/** Checks metadata that is available without reading the file. */
export function checkFileMetadata(
  file: Pick<File, 'name' | 'type' | 'size'>,
): CheckResult<DocumentFormat> {
  const format = detectFormat(file.name)
  if (!format) return { ok: false, code: 'unsupported-type' }

  // A specific MIME type that contradicts the extension is rejected; generic or missing ones are not.
  const mimeType = file.type.toLowerCase()
  if (!GENERIC_MIME_TYPES.includes(mimeType) && !DOCUMENT_FORMATS[format].mimeTypes.includes(mimeType)) {
    return { ok: false, code: 'mime-mismatch' }
  }

  if (file.size === 0) return { ok: false, code: 'empty-file' }
  if (file.size > PROVISIONAL_MAX_FILE_SIZE_BYTES) return { ok: false, code: 'too-large' }

  return { ok: true, value: format }
}

/** Basic signature check: the PDF header must appear within the bytes given. */
export function hasPdfSignature(headBytes: Uint8Array): boolean {
  const head = String.fromCharCode(...headBytes)
  return head.includes(PDF_SIGNATURE)
}

/** Rejects decoded text that is empty or clearly binary. */
export function checkTextContent(text: string): CheckResult<string> {
  if (text.includes('\u0000')) return { ok: false, code: 'binary-content' }
  if (text.trim().length === 0) return { ok: false, code: 'empty-text' }
  return { ok: true, value: text }
}

/** Parses JSON and returns it pretty-printed. No specific schema is assumed. */
export function checkJsonContent(text: string): CheckResult<string> {
  const textCheck = checkTextContent(text)
  if (!textCheck.ok) return textCheck

  try {
    return { ok: true, value: JSON.stringify(JSON.parse(text), null, 2) }
  } catch {
    return { ok: false, code: 'invalid-json' }
  }
}
