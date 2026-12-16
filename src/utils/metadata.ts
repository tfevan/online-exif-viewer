export type RemovableFormat = 'jpeg' | 'png'

export interface CleanedImage {
  blob: Blob
  fileName: string
  originalSize: number
  cleanedSize: number
}

export class MetadataRemovalError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MetadataRemovalError'
  }
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

// Ancillary PNG chunks that carry text, EXIF data or a timestamp.
const PNG_REMOVED_CHUNKS = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME'])

const SOI = 0xd8
const EOI = 0xd9
const SOS = 0xda
const APP0 = 0xe0
const APP1 = 0xe1
const APP2 = 0xe2
const APP14 = 0xee
const COM = 0xfe

const REMOVABLE_EXTENSIONS = ['jpg', 'jpeg', 'png']
const REMOVABLE_MIME_TYPES = ['image/jpeg', 'image/png']

/**
 * Checks by name and MIME type whether metadata can be removed from the file.
 */
export function supportsMetadataRemoval(file: Pick<File, 'name' | 'type'>): boolean {
  const extension = file.name.slice(file.name.lastIndexOf('.') + 1).toLowerCase()

  return REMOVABLE_EXTENSIONS.includes(extension) || REMOVABLE_MIME_TYPES.includes(file.type)
}

/**
 * Detects the image format from its magic bytes, or null when it is not JPEG or PNG.
 */
export function detectImageFormat(bytes: Uint8Array): RemovableFormat | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === SOI && bytes[2] === 0xff) {
    return 'jpeg'
  }

  if (bytes.length >= PNG_SIGNATURE.length && PNG_SIGNATURE.every((byte, i) => bytes[i] === byte)) {
    return 'png'
  }

  return null
}

/**
 * Builds the output file name, e.g. holiday.JPG becomes holiday-clean.jpg.
 */
export function buildCleanFileName(fileName: string, format: RemovableFormat): string {
  const dotIndex = fileName.lastIndexOf('.')
  const baseName = (dotIndex > 0 ? fileName.slice(0, dotIndex) : fileName) || 'image'
  const originalExtension = dotIndex > 0 ? fileName.slice(dotIndex + 1).toLowerCase() : ''
  const extension = format === 'png' ? 'png' : originalExtension === 'jpeg' ? 'jpeg' : 'jpg'

  return `${baseName}-clean.${extension}`
}

function startsWithAscii(bytes: Uint8Array, offset: number, text: string): boolean {
  return [...text].every((character, i) => bytes[offset + i] === character.charCodeAt(0))
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset]! << 24) |
      (bytes[offset + 1]! << 16) |
      (bytes[offset + 2]! << 8) |
      bytes[offset + 3]!) >>>
    0
  )
}

/**
 * Joins byte chunks into one array, mainly useful for tests and small files.
 */
export function concatBytes(parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((total, part) => total + part.length, 0))
  let offset = 0

  for (const part of parts) {
    result.set(part, offset)
    offset += part.length
  }

  return result
}

interface JpegSegment {
  marker: number
  start: number
  end: number
}

/**
 * Reads the marker segment that starts at the given offset, skipping fill bytes.
 */
function readJpegSegment(bytes: Uint8Array, offset: number): JpegSegment {
  if (bytes[offset] !== 0xff) {
    throw new MetadataRemovalError('This JPEG file is damaged.')
  }

  let start = offset

  while (bytes[start + 1] === 0xff) {
    start += 1
  }

  const marker = bytes[start + 1]

  if (marker === undefined) {
    throw new MetadataRemovalError('This JPEG file ended unexpectedly.')
  }

  const standalone = marker === EOI || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)

  if (standalone) {
    return { marker, start, end: start + 2 }
  }

  if (start + 3 >= bytes.length) {
    throw new MetadataRemovalError('This JPEG file ended unexpectedly.')
  }

  const length = (bytes[start + 2]! << 8) | bytes[start + 3]!
  const end = start + 2 + length

  if (length < 2 || end > bytes.length) {
    throw new MetadataRemovalError('This JPEG file is damaged.')
  }

  return { marker, start, end }
}

/**
 * Finds where the entropy-coded image data after a scan header ends (the next real marker).
 */
function findJpegScanEnd(bytes: Uint8Array, start: number): number {
  let index = start

  while (index < bytes.length - 1) {
    if (bytes[index] === 0xff) {
      const next = bytes[index + 1]!

      if (next === 0x00 || (next >= 0xd0 && next <= 0xd7)) {
        index += 2
        continue
      }

      if (next === 0xff) {
        index += 1
        continue
      }

      return index
    }

    index += 1
  }

  return bytes.length
}

/**
 * Reads the EXIF orientation (1-8) from a JPEG, defaulting to 1 when it is missing.
 */
export function readJpegOrientation(bytes: Uint8Array): number {
  try {
    let offset = 2

    while (offset < bytes.length) {
      const segment = readJpegSegment(bytes, offset)

      if (segment.marker === SOS || segment.marker === EOI) {
        break
      }

      if (segment.marker === APP1 && startsWithAscii(bytes, segment.start + 4, 'Exif\0\0')) {
        const view = new DataView(
          bytes.buffer,
          bytes.byteOffset + segment.start,
          segment.end - segment.start,
        )
        const tiffStart = 10
        const littleEndian = view.getUint16(tiffStart) === 0x4949
        const ifdStart = tiffStart + view.getUint32(tiffStart + 4, littleEndian)
        const entryCount = view.getUint16(ifdStart, littleEndian)

        for (let i = 0; i < entryCount; i += 1) {
          const entryOffset = ifdStart + 2 + i * 12

          if (view.getUint16(entryOffset, littleEndian) === 0x0112) {
            const orientation = view.getUint16(entryOffset + 8, littleEndian)

            return orientation >= 1 && orientation <= 8 ? orientation : 1
          }
        }

        return 1
      }

      offset = segment.end
    }
  } catch {
    // A malformed EXIF block just means the orientation is unknown.
  }

  return 1
}

/**
 * Builds a minimal EXIF block holding only the orientation, so a rotated photo keeps displaying upright.
 */
function buildOrientationSegment(orientation: number): Uint8Array {
  // prettier-ignore
  return Uint8Array.of(
    0xff, APP1, 0x00, 0x22,
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
    0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08,
    0x00, 0x01,
    0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, orientation, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00,
  )
}

/**
 * Decides whether a JPEG marker segment is needed to display the image correctly.
 */
function shouldKeepJpegSegment(bytes: Uint8Array, segment: JpegSegment): boolean {
  const payload = segment.start + 4

  switch (segment.marker) {
    case APP0:
      return startsWithAscii(bytes, payload, 'JFIF\0')
    case APP2:
      return startsWithAscii(bytes, payload, 'ICC_PROFILE\0')
    case APP14:
      return startsWithAscii(bytes, payload, 'Adobe')
    case COM:
      return false
    default:
      // APP1 (EXIF, XMP), APP3-APP13 (IPTC, Photoshop, ...) and APP15 hold metadata.
      return !(segment.marker >= 0xe1 && segment.marker <= 0xef)
  }
}

/**
 * Removes EXIF, XMP, IPTC, comments, thumbnails and trailing data from a JPEG without re-encoding it.
 * Colour profiles are kept, and the orientation is preserved so the photo does not rotate.
 */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array[] {
  if (detectImageFormat(bytes) !== 'jpeg') {
    throw new MetadataRemovalError('This is not a valid JPEG file.')
  }

  const orientation = readJpegOrientation(bytes)
  const orientationSegment = orientation > 1 ? buildOrientationSegment(orientation) : null
  const parts: Uint8Array[] = [bytes.subarray(0, 2)]
  let orientationPending = orientationSegment !== null
  let offset = 2

  while (offset < bytes.length) {
    const segment = readJpegSegment(bytes, offset)

    if (segment.marker === EOI) {
      parts.push(Uint8Array.of(0xff, EOI))

      return parts
    }

    const isJfif = segment.marker === APP0 && startsWithAscii(bytes, segment.start + 4, 'JFIF\0')

    if (orientationPending && orientationSegment && !isJfif) {
      parts.push(orientationSegment)
      orientationPending = false
    }

    if (shouldKeepJpegSegment(bytes, segment)) {
      parts.push(bytes.subarray(segment.start, segment.end))
    }

    offset = segment.end

    if (segment.marker === SOS) {
      const scanEnd = findJpegScanEnd(bytes, offset)

      parts.push(bytes.subarray(offset, scanEnd))
      offset = scanEnd
    }
  }

  throw new MetadataRemovalError('This JPEG file ended unexpectedly.')
}

/**
 * Removes EXIF, text chunks and the modification time from a PNG without re-encoding it.
 */
export function stripPngMetadata(bytes: Uint8Array): Uint8Array[] {
  if (detectImageFormat(bytes) !== 'png') {
    throw new MetadataRemovalError('This is not a valid PNG file.')
  }

  const parts: Uint8Array[] = [bytes.subarray(0, PNG_SIGNATURE.length)]
  let offset = PNG_SIGNATURE.length

  while (offset + 12 <= bytes.length) {
    const length = readUint32(bytes, offset)
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8))
    const end = offset + 12 + length

    if (end > bytes.length) {
      throw new MetadataRemovalError('This PNG file is damaged.')
    }

    if (!PNG_REMOVED_CHUNKS.has(type)) {
      parts.push(bytes.subarray(offset, end))
    }

    offset = end

    if (type === 'IEND') {
      return parts
    }
  }

  throw new MetadataRemovalError('This PNG file ended unexpectedly.')
}

/**
 * Returns a copy of a JPEG or PNG file with all embedded metadata removed.
 */
export async function removeMetadata(file: File): Promise<CleanedImage> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const format = detectImageFormat(bytes)

  if (!format) {
    throw new MetadataRemovalError('Metadata removal is available for JPEG and PNG images only.')
  }

  const parts = format === 'jpeg' ? stripJpegMetadata(bytes) : stripPngMetadata(bytes)
  const blob = new Blob(parts as BlobPart[], {
    type: format === 'jpeg' ? 'image/jpeg' : 'image/png',
  })

  return {
    blob,
    fileName: buildCleanFileName(file.name, format),
    originalSize: bytes.length,
    cleanedSize: blob.size,
  }
}
