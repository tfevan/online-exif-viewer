/**
 * Joins byte arrays into one array.
 */
export function join(...parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((total, part) => total + part.length, 0))
  let offset = 0

  for (const part of parts) {
    result.set(part, offset)
    offset += part.length
  }

  return result
}

/**
 * Converts text to ASCII bytes.
 */
export function ascii(text: string): Uint8Array {
  return Uint8Array.from([...text].map((character) => character.charCodeAt(0)))
}

/**
 * Builds a JPEG marker segment: FF, marker, 2-byte length, payload.
 */
export function jpegSegment(marker: number, payload: Uint8Array): Uint8Array {
  const length = payload.length + 2

  return join(Uint8Array.of(0xff, marker, length >> 8, length & 0xff), payload)
}

/**
 * Builds an APP1 EXIF segment with a Make tag and an orientation tag.
 */
export function exifSegment(orientation: number, littleEndian = false): Uint8Array {
  const u16 = (value: number): number[] =>
    littleEndian ? [value & 0xff, value >> 8] : [value >> 8, value & 0xff]
  const u32 = (value: number): number[] =>
    littleEndian ? [value & 0xff, 0, 0, 0] : [0, 0, 0, value & 0xff]

  return jpegSegment(
    0xe1,
    join(
      ascii('Exif\0\0'),
      ascii(littleEndian ? 'II' : 'MM'),
      Uint8Array.from([...u16(42), ...u32(8)]),
      Uint8Array.from(u16(2)),
      // Make = "Abc"
      Uint8Array.from([...u16(0x010f), ...u16(2), ...u32(4), 0x41, 0x62, 0x63, 0x00]),
      // Orientation
      Uint8Array.from([...u16(0x0112), ...u16(3), ...u32(1), ...u16(orientation), 0, 0]),
      Uint8Array.from(u32(0)),
    ),
  )
}

export const SOI = Uint8Array.of(0xff, 0xd8)
export const EOI = Uint8Array.of(0xff, 0xd9)
export const JFIF = jpegSegment(
  0xe0,
  join(ascii('JFIF\0'), Uint8Array.of(1, 1, 0, 0, 1, 0, 1, 0, 0)),
)
export const ICC = jpegSegment(0xe2, join(ascii('ICC_PROFILE\0'), Uint8Array.of(1, 1, 9, 9)))
export const ADOBE = jpegSegment(0xee, join(ascii('Adobe'), Uint8Array.of(0, 100, 0, 0, 0, 0, 1)))
export const XMP = jpegSegment(0xe1, ascii('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta/>'))
export const IPTC = jpegSegment(0xed, ascii('Photoshop 3.0\0secret'))
export const COMMENT = jpegSegment(0xfe, ascii('shot at home'))
export const MPF = jpegSegment(0xe2, ascii('MPF\0extra-image-offsets'))
export const DQT = jpegSegment(0xdb, Uint8Array.of(0, 1, 2, 3))
export const SOS = jpegSegment(0xda, Uint8Array.of(1, 1, 0, 0, 0x3f, 0))
// Entropy data with a stuffed 0xFF00 byte and a restart marker that must not end the scan.
export const SCAN_DATA = Uint8Array.of(0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56)

/**
 * Builds a small, structurally valid JPEG full of metadata segments.
 */
export function buildJpeg(options: { orientation?: number; trailing?: boolean } = {}): Uint8Array {
  const { orientation = 1, trailing = true } = options

  return join(
    SOI,
    JFIF,
    exifSegment(orientation),
    XMP,
    IPTC,
    COMMENT,
    MPF,
    ICC,
    ADOBE,
    DQT,
    SOS,
    SCAN_DATA,
    EOI,
    trailing ? ascii('TRAILING-SECRET') : new Uint8Array(),
  )
}

/**
 * The same JPEG as buildJpeg, but with every metadata segment already removed.
 */
export function buildCleanJpeg(): Uint8Array {
  return join(SOI, JFIF, ICC, ADOBE, DQT, SOS, SCAN_DATA, EOI)
}

/**
 * The minimal 36-byte EXIF block that keeps only the orientation tag.
 */
export function orientationOnlySegment(orientation: number): Uint8Array {
  // prettier-ignore
  return Uint8Array.of(
    0xff, 0xe1, 0x00, 0x22,
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
    0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08,
    0x00, 0x01,
    0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, orientation, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00,
  )
}

export const PNG_SIGNATURE = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)

/**
 * Builds a PNG chunk with a placeholder CRC (the stripper does not validate it).
 */
export function pngChunk(type: string, data: Uint8Array = new Uint8Array()): Uint8Array {
  const length = data.length

  return join(
    Uint8Array.of(
      (length >>> 24) & 0xff,
      (length >>> 16) & 0xff,
      (length >>> 8) & 0xff,
      length & 0xff,
    ),
    ascii(type),
    data,
    Uint8Array.of(0, 0, 0, 0),
  )
}

export const PNG_KEPT = [
  pngChunk('IHDR', new Uint8Array(13)),
  pngChunk('pHYs', new Uint8Array(9)),
  pngChunk('iCCP', ascii('profile')),
  pngChunk('IDAT', Uint8Array.of(1, 2, 3, 4)),
  pngChunk('IEND'),
]

/**
 * Builds a small PNG containing text, EXIF and time chunks plus trailing garbage.
 */
export function buildPng(): Uint8Array {
  const [ihdr, phys, iccp, idat, iend] = PNG_KEPT as [
    Uint8Array,
    Uint8Array,
    Uint8Array,
    Uint8Array,
    Uint8Array,
  ]

  return join(
    PNG_SIGNATURE,
    ihdr,
    pngChunk('tEXt', ascii('Author\0Jane')),
    pngChunk('eXIf', ascii('MM\0*exif-data')),
    pngChunk('iTXt', ascii('XML:com.adobe.xmp\0')),
    pngChunk('zTXt', ascii('Comment\0\0zz')),
    pngChunk('tIME', new Uint8Array(7)),
    phys,
    iccp,
    idat,
    iend,
    ascii('TRAILING-SECRET'),
  )
}

/**
 * The same PNG as buildPng, but with metadata chunks and trailing data removed.
 */
export function buildCleanPng(): Uint8Array {
  return join(PNG_SIGNATURE, ...PNG_KEPT)
}
