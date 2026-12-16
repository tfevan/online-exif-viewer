import { describe, expect, it } from 'vitest'
import {
  MetadataRemovalError,
  buildCleanFileName,
  concatBytes,
  detectImageFormat,
  readJpegOrientation,
  removeMetadata,
  stripJpegMetadata,
  stripPngMetadata,
  supportsMetadataRemoval,
} from '@/utils/metadata'
import {
  COMMENT,
  DQT,
  EOI,
  JFIF,
  SCAN_DATA,
  SOI,
  SOS,
  ascii,
  buildCleanJpeg,
  buildCleanPng,
  buildJpeg,
  buildPng,
  exifSegment,
  join,
  jpegSegment,
  orientationOnlySegment,
} from '@/utils/__tests__/fixtures'

const strip = (bytes: Uint8Array): Uint8Array => concatBytes(stripJpegMetadata(bytes))

function contains(haystack: Uint8Array, needle: string): boolean {
  return Buffer.from(haystack).includes(needle)
}

describe('detectImageFormat', () => {
  it('detects JPEG and PNG by their magic bytes', () => {
    expect(detectImageFormat(buildJpeg())).toBe('jpeg')
    expect(detectImageFormat(buildPng())).toBe('png')
  })

  it('returns null for anything else', () => {
    expect(detectImageFormat(ascii('GIF89a......'))).toBeNull()
    expect(detectImageFormat(new Uint8Array())).toBeNull()
  })
})

describe('supportsMetadataRemoval', () => {
  it.each([
    ['photo.JPG', '', true],
    ['photo.jpeg', '', true],
    ['photo.png', '', true],
    ['blob', 'image/png', true],
    ['photo.heic', 'image/heic', false],
    ['photo.tiff', '', false],
  ])('%s (%s) → %s', (name, type, expected) => {
    expect(supportsMetadataRemoval({ name, type })).toBe(expected)
  })
})

describe('buildCleanFileName', () => {
  it.each([
    ['holiday.JPG', 'jpeg', 'holiday-clean.jpg'],
    ['holiday.jpeg', 'jpeg', 'holiday-clean.jpeg'],
    ['holiday.png', 'png', 'holiday-clean.png'],
    ['my.trip.photo.jpg', 'jpeg', 'my.trip.photo-clean.jpg'],
    ['no-extension', 'jpeg', 'no-extension-clean.jpg'],
  ] as const)('%s → %s', (name, format, expected) => {
    expect(buildCleanFileName(name, format)).toBe(expected)
  })
})

describe('readJpegOrientation', () => {
  it.each([1, 3, 6, 8])('reads orientation %s from big-endian EXIF', (orientation) => {
    const jpeg = join(SOI, exifSegment(orientation), SOS, SCAN_DATA, EOI)

    expect(readJpegOrientation(jpeg)).toBe(orientation)
  })

  it('reads little-endian EXIF', () => {
    const jpeg = join(SOI, exifSegment(6, true), SOS, SCAN_DATA, EOI)

    expect(readJpegOrientation(jpeg)).toBe(6)
  })

  it('falls back to 1 when EXIF is missing, invalid or truncated', () => {
    expect(readJpegOrientation(buildCleanJpeg())).toBe(1)
    expect(readJpegOrientation(join(SOI, exifSegment(9), SOS, SCAN_DATA, EOI))).toBe(1)
    expect(readJpegOrientation(join(SOI, jpegSegment(0xe1, ascii('Exif\0\0MM\0*'))))).toBe(1)
  })
})

describe('stripJpegMetadata', () => {
  it('removes every metadata segment and trailing data but keeps the image intact', () => {
    expect(strip(buildJpeg())).toEqual(buildCleanJpeg())
  })

  it('leaves no readable metadata behind', () => {
    const output = strip(buildJpeg({ orientation: 6 }))

    for (const secret of ['Abc', 'xmpmeta', 'Photoshop', 'shot at home', 'MPF', 'TRAILING']) {
      expect(contains(output, secret)).toBe(false)
    }
  })

  it('keeps colour profile, Adobe marker and JFIF header', () => {
    const output = strip(buildJpeg())

    expect(contains(output, 'ICC_PROFILE')).toBe(true)
    expect(contains(output, 'Adobe')).toBe(true)
    expect(contains(output, 'JFIF')).toBe(true)
  })

  it('does not end the scan at stuffed bytes or restart markers', () => {
    const output = strip(buildJpeg())
    const scanStart = output.length - EOI.length - SCAN_DATA.length

    expect(output.subarray(scanStart, scanStart + SCAN_DATA.length)).toEqual(SCAN_DATA)
  })

  it('keeps only the orientation, right after the JFIF header, for rotated photos', () => {
    const output = strip(buildJpeg({ orientation: 6 }))
    const expected = join(SOI, JFIF, orientationOnlySegment(6))

    expect(output.subarray(0, expected.length)).toEqual(expected)
    expect(readJpegOrientation(output)).toBe(6)
    expect(output.length).toBe(buildCleanJpeg().length + orientationOnlySegment(6).length)
  })

  it('handles progressive JPEGs with several scans and drops metadata between them', () => {
    const jpeg = join(SOI, JFIF, SOS, SCAN_DATA, COMMENT, DQT, SOS, SCAN_DATA, EOI)

    expect(strip(jpeg)).toEqual(join(SOI, JFIF, SOS, SCAN_DATA, DQT, SOS, SCAN_DATA, EOI))
  })

  it('rejects files that are not JPEGs', () => {
    expect(() => stripJpegMetadata(buildPng())).toThrow(MetadataRemovalError)
  })

  it('rejects truncated or damaged JPEGs', () => {
    const noEnd = buildJpeg({ trailing: false }).subarray(0, -2)
    const badLength = join(SOI, Uint8Array.of(0xff, 0xe1, 0xff, 0xff), ascii('short'))

    expect(() => stripJpegMetadata(noEnd)).toThrow(/ended unexpectedly/)
    expect(() => stripJpegMetadata(badLength)).toThrow(/damaged/)
  })
})

describe('stripPngMetadata', () => {
  it('removes text, EXIF and time chunks plus trailing data', () => {
    expect(concatBytes(stripPngMetadata(buildPng()))).toEqual(buildCleanPng())
  })

  it('leaves no readable metadata behind', () => {
    const output = concatBytes(stripPngMetadata(buildPng()))

    for (const secret of ['Jane', 'exif-data', 'adobe', 'TRAILING']) {
      expect(contains(output, secret)).toBe(false)
    }
  })

  it('rejects other formats and truncated files', () => {
    expect(() => stripPngMetadata(buildJpeg())).toThrow(MetadataRemovalError)
    expect(() => stripPngMetadata(buildPng().subarray(0, 40))).toThrow(MetadataRemovalError)
  })
})

describe('removeMetadata', () => {
  it('returns a cleaned JPEG blob with a new name and sizes', async () => {
    const source = buildJpeg()
    const file = new File([source as BlobPart], 'Holiday.JPG', { type: 'image/jpeg' })
    const result = await removeMetadata(file)

    expect(result.fileName).toBe('Holiday-clean.jpg')
    expect(result.blob.type).toBe('image/jpeg')
    expect(result.originalSize).toBe(source.length)
    expect(result.cleanedSize).toBe(buildCleanJpeg().length)
    expect(result.cleanedSize).toBeLessThan(result.originalSize)
  })

  it('cleans PNG files too', async () => {
    const file = new File([buildPng() as BlobPart], 'shot.png', { type: 'image/png' })
    const result = await removeMetadata(file)

    expect(result.fileName).toBe('shot-clean.png')
    expect(result.blob.type).toBe('image/png')
    expect(result.cleanedSize).toBe(buildCleanPng().length)
  })

  it('refuses unsupported formats', async () => {
    const file = new File([ascii('RIFFxxxxWEBP') as BlobPart], 'photo.webp', { type: 'image/webp' })

    await expect(removeMetadata(file)).rejects.toThrow(/JPEG and PNG/)
  })
})
