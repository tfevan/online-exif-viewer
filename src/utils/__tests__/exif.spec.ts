import { describe, expect, it } from 'vitest'
import {
  buildGoogleMapsUrl,
  buildOpenStreetMapUrl,
  exifToJson,
  extractGps,
  groupExifData,
} from '@/utils/exif'

const sample = {
  Make: 'Canon',
  Model: 'Canon EOS R5',
  LensModel: 'RF24-70mm F2.8 L IS USM',
  FocalLength: 35,
  ExposureTime: 0.004,
  FNumber: 2.8,
  ISO: 400,
  ExposureCompensation: -0.7,
  DateTimeOriginal: new Date(2024, 5, 1, 18, 30, 0),
  GPSLatitude: [23, 48, 37.2],
  GPSLatitudeRef: 'N',
  latitude: 23.810333,
  longitude: 90.413889,
  MakerNote: new Uint8Array(10),
  Software: '   ',
  CustomTag: 'hello',
}

describe('groupExifData', () => {
  const groups = groupExifData(sample)

  it('orders groups logically and skips empty ones', () => {
    expect(groups.map((group) => group.id)).toEqual([
      'camera',
      'lens',
      'exposure',
      'datetime',
      'gps',
      'other',
    ])
  })

  it('formats exposure values for humans', () => {
    const exposure = groups.find((group) => group.id === 'exposure')

    expect(exposure?.entries.map((entry) => [entry.label, entry.value])).toEqual([
      ['Exposure Time', '1/250 s'],
      ['Aperture', 'f/2.8'],
      ['ISO', 'ISO 400'],
      ['Exposure Compensation', '-0.7 EV'],
    ])
  })

  it('hides noisy, empty and raw GPS tags', () => {
    const keys = groups.flatMap((group) => group.entries.map((entry) => entry.key))

    expect(keys).not.toContain('MakerNote')
    expect(keys).not.toContain('Software')
    expect(keys).not.toContain('GPSLatitude')
    expect(keys).not.toContain('GPSLatitudeRef')
  })

  it('puts unknown tags into the other group with a readable label', () => {
    const other = groups.find((group) => group.id === 'other')

    expect(other?.entries).toEqual([{ key: 'CustomTag', label: 'Custom Tag', value: 'hello' }])
  })

  it('returns no groups for empty data', () => {
    expect(groupExifData({})).toEqual([])
  })
})

describe('extractGps', () => {
  it('returns coordinates when present', () => {
    expect(extractGps({ latitude: 1.5, longitude: -2.5, GPSAltitude: 12 })).toEqual({
      latitude: 1.5,
      longitude: -2.5,
      altitude: 12,
    })
  })

  it('returns null for missing or out-of-range values', () => {
    expect(extractGps({})).toBeNull()
    expect(extractGps({ latitude: 95, longitude: 10 })).toBeNull()
    expect(extractGps({ latitude: 10, longitude: 200 })).toBeNull()
    expect(extractGps({ latitude: '10', longitude: 10 })).toBeNull()
  })
})

describe('map links', () => {
  const coordinates = { latitude: 23.81, longitude: 90.41, altitude: null }

  it('builds OpenStreetMap and Google Maps URLs', () => {
    expect(buildOpenStreetMapUrl(coordinates)).toBe(
      'https://www.openstreetmap.org/?mlat=23.81&mlon=90.41#map=15/23.81/90.41',
    )
    expect(buildGoogleMapsUrl(coordinates)).toBe('https://www.google.com/maps?q=23.81,90.41')
  })
})

describe('exifToJson', () => {
  it('serialises dates and binary data safely', () => {
    const json = exifToJson({
      taken: new Date(2024, 0, 2, 3, 4, 5),
      invalid: new Date('nope'),
      blob: new Uint8Array(4),
      ISO: 100,
    })

    expect(JSON.parse(json)).toEqual({
      taken: '2024-01-02 03:04:05',
      invalid: null,
      blob: '[binary 4 bytes]',
      ISO: 100,
    })
  })
})
