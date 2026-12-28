/** Thrown when bytes are not valid UTF-8. */
export class TextDecodingError extends Error {
  constructor() {
    super('Content is not valid UTF-8')
    this.name = 'TextDecodingError'
  }
}

/** Reads up to `byteCount` bytes from the start of the file. */
export async function readFileHead(file: Blob, byteCount: number): Promise<Uint8Array> {
  return new Uint8Array(await file.slice(0, byteCount).arrayBuffer())
}

/**
 * Reads the whole file as UTF-8 text. A leading BOM is removed.
 * Throws TextDecodingError for invalid UTF-8 instead of silently inserting replacement characters.
 */
export async function readFileAsUtf8(file: Blob): Promise<string> {
  const buffer = await file.arrayBuffer()
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch {
    throw new TextDecodingError()
  }
}
