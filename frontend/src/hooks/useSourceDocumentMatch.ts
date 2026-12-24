import { useEffect, useState } from 'react'
import type { SourceDocumentIdentity } from '../types/argumentation'
import type { SelectedDocument } from '../types/document'

/**
 * Whether the document selected on this computer is the one the analysis ran on:
 * - `no-local-document`: nothing usable is selected locally (none, or not a valid document);
 * - `unverifiable`: the backend gave no content hash, or the browser cannot compute one;
 * - `checking`: hashing the local file;
 * - `matched` / `mismatch`: SHA-256 of the local bytes compared with the submitted document's.
 * A matching file name is never treated as proof.
 */
export type DocumentMatch = 'no-local-document' | 'unverifiable' | 'checking' | 'matched' | 'mismatch'

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

const canHash = () => typeof crypto !== 'undefined' && crypto.subtle !== undefined

export function useSourceDocumentMatch(
  identity: SourceDocumentIdentity,
  localDocument: SelectedDocument | null,
): DocumentMatch {
  const expected = identity.sha256?.trim().toLowerCase()
  const usable = localDocument?.status === 'valid' ? localDocument : null
  const key = usable && expected && canHash() ? `${usable.id}:${expected}` : null
  const [result, setResult] = useState<{ key: string; matched: boolean } | null>(null)

  useEffect(() => {
    if (!key || !usable || !expected) return
    let cancelled = false
    sha256Hex(usable.file)
      .then((actual) => !cancelled && setResult({ key, matched: actual === expected }))
      .catch(() => !cancelled && setResult({ key, matched: false }))
    return () => {
      cancelled = true
    }
  }, [key, usable, expected])

  if (!usable) return 'no-local-document'
  if (!key) return 'unverifiable'
  if (result?.key !== key) return 'checking'
  return result.matched ? 'matched' : 'mismatch'
}
