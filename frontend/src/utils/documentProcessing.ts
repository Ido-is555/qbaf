import { DOCUMENT_ERROR_MESSAGES, PDF_SIGNATURE_SEARCH_BYTES } from '../constants/documentConfig'
import type {
  DocumentContent,
  DocumentErrorCode,
  DocumentFormat,
  DocumentProcessingResult,
} from '../types/document'
import { readFileAsUtf8, readFileHead, TextDecodingError } from './documentReader'
import {
  checkFileMetadata,
  checkJsonContent,
  checkTextContent,
  hasPdfSignature,
} from './documentValidation'

const failure = (code: DocumentErrorCode): DocumentProcessingResult => ({
  ok: false,
  error: { code, message: DOCUMENT_ERROR_MESSAGES[code] },
})

const success = (content: DocumentContent): DocumentProcessingResult => ({ ok: true, content })

async function readContent(file: File, format: DocumentFormat): Promise<DocumentProcessingResult> {
  switch (format) {
    case 'pdf': {
      const head = await readFileHead(file, PDF_SIGNATURE_SEARCH_BYTES)
      return hasPdfSignature(head) ? success({ format: 'pdf' }) : failure('invalid-pdf')
    }
    case 'txt': {
      const check = checkTextContent(await readFileAsUtf8(file))
      return check.ok ? success({ format: 'txt', text: check.value }) : failure(check.code)
    }
    case 'json': {
      const check = checkJsonContent(await readFileAsUtf8(file))
      return check.ok ? success({ format: 'json', formatted: check.value }) : failure(check.code)
    }
  }
}

/** Validates a selected file and extracts what the preview needs. Never throws. */
export async function processDocument(file: File): Promise<DocumentProcessingResult> {
  const metadata = checkFileMetadata(file)
  if (!metadata.ok) return failure(metadata.code)

  try {
    return await readContent(file, metadata.value)
  } catch (error) {
    return failure(error instanceof TextDecodingError ? 'invalid-encoding' : 'read-failed')
  }
}
