import { describe, expect, it } from 'vitest'
import {
  formatAperture,
  formatBytes,
  formatCoordinate,
  formatDateTime,
  formatDms,
  formatExposureCompensation,
  formatExposureTime,
  formatFocalLength,
  formatGenericValue,
  formatLensInfo,
  formatNumber,
  humanizeTagName,
} from '@/utils/format'

describe('formatBytes', () => {
  it.each([
    [0, '0 B'],
    [-5, '0 B'],
    [512, '512 B'],
    [1024, '1.0 KB'],
    [1536, '1.5 KB'],
    [5 * 1024 * 1024, '5.0 MB'],
    [Number.NaN, '0 B'],
  ])('formats %s as %s', (input, expected) => {
    expect(formatBytes(input)).toBe(expected)
  })
})

describe('formatNumber', () => {
  it('keeps integers untouched and trims trailing zeros', () => {
    expect(formatNumber(5)).toBe('5')
    expect(formatNumber(2.5)).toBe('2.5')
    expect(formatNumber(1.123456789)).toBe('1.1235')
    expect(formatNumber(1.123456789, 2)).toBe('1.12')
  })
})

describe('formatExposureTime', () => {
  it.each([
    [1 / 250, '1/250 s'],
    [0.5, '1/2 s'],
    [1, '1 s'],
    [2.5, '2.5 s'],
    [30, '30 s'],
  ])('formats %s seconds as %s', (input, expected) => {
    expect(formatExposureTime(input)).toBe(expected)
  })
})

describe('photographic formatters', () => {
  it('formats aperture, focal length and exposure compensation', () => {
    expect(formatAperture(2.8)).toBe('f/2.8')
    expect(formatAperture(8)).toBe('f/8')
    expect(formatFocalLength(35)).toBe('35 mm')
    expect(formatFocalLength(23.5)).toBe('23.5 mm')
    expect(formatExposureCompensation(0.7)).toBe('+0.7 EV')
    expect(formatExposureCompensation(-1)).toBe('-1 EV')
    expect(formatExposureCompensation(0)).toBe('0 EV')
  })
})

describe('formatLensInfo', () => {
  it('formats zoom lenses with a variable aperture', () => {
    expect(formatLensInfo([24, 70, 2.8, 4])).toBe('24–70 mm f/2.8–4')
  })

  it('formats prime lenses with a fixed aperture', () => {
    expect(formatLensInfo([50, 50, 1.8, 1.8])).toBe('50 mm f/1.8')
  })

  it('omits the aperture when it is unknown', () => {
    expect(formatLensInfo([50, 50, 0, 0])).toBe('50 mm')
  })

  it('falls back to a plain list for incomplete data', () => {
    expect(formatLensInfo([50])).toBe('50')
  })
})

describe('formatDateTime', () => {
  it('formats a local date', () => {
    expect(formatDateTime(new Date(2024, 5, 1, 8, 5, 9))).toBe('2024-06-01 08:05:09')
  })

  it('handles invalid dates', () => {
    expect(formatDateTime(new Date('nope'))).toBe('Invalid date')
  })
})

describe('coordinates', () => {
  it('adds the correct hemisphere letter', () => {
    expect(formatCoordinate(23.810333, 'latitude')).toBe('23.810333° N')
    expect(formatCoordinate(-33.8688, 'latitude')).toBe('33.868800° S')
    expect(formatCoordinate(90.413889, 'longitude')).toBe('90.413889° E')
    expect(formatCoordinate(-122.4194, 'longitude')).toBe('122.419400° W')
  })

  it('formats degrees, minutes and seconds', () => {
    expect(formatDms([23, 48, 37.2])).toBe(`23° 48' 37.2"`)
  })
})

describe('humanizeTagName', () => {
  it.each([
    ['DateTimeOriginal', 'Date Time Original'],
    ['ExifImageWidth', 'Exif Image Width'],
    ['GPSAltitudeRef', 'GPS Altitude Ref'],
    ['make', 'Make'],
  ])('turns %s into %s', (input, expected) => {
    expect(humanizeTagName(input)).toBe(expected)
  })
})

describe('formatGenericValue', () => {
  it('returns null for empty values', () => {
    expect(formatGenericValue(null)).toBeNull()
    expect(formatGenericValue(undefined)).toBeNull()
    expect(formatGenericValue('   ')).toBeNull()
    expect(formatGenericValue([])).toBeNull()
    expect(formatGenericValue(Number.NaN)).toBeNull()
  })

  it('formats primitives', () => {
    expect(formatGenericValue(' Canon\0 ')).toBe('Canon')
    expect(formatGenericValue(3.14159265)).toBe('3.1416')
    expect(formatGenericValue(true)).toBe('Yes')
    expect(formatGenericValue(false)).toBe('No')
  })

  it('formats dates, binary data and arrays', () => {
    expect(formatGenericValue(new Date(2024, 0, 2, 3, 4, 5))).toBe('2024-01-02 03:04:05')
    expect(formatGenericValue(new Uint8Array(2048))).toBe('Binary data (2.0 KB)')
    expect(formatGenericValue([1, 2, 3])).toBe('1, 2, 3')
    expect(formatGenericValue(Array.from({ length: 40 }, (_, index) => index))).toBe('40 values')
  })
})
