import type { ExifEntry, ExifGroup, ExifGroupId, GpsCoordinates, RawExifData } from '@/types/exif'
import {
  formatAperture,
  formatCoordinate,
  formatDateTime,
  formatExposureCompensation,
  formatExposureTime,
  formatFocalLength,
  formatGenericValue,
  formatLensInfo,
  humanizeTagName,
} from '@/utils/format'

type ValueFormatter = (value: unknown) => string | null

const GROUP_TITLES: Record<ExifGroupId, string> = {
  camera: 'Camera',
  lens: 'Lens',
  exposure: 'Exposure',
  datetime: 'Date & Time',
  image: 'Image',
  gps: 'Location',
  other: 'Other Tags',
}

const GROUP_ORDER: ExifGroupId[] = [
  'camera',
  'lens',
  'exposure',
  'datetime',
  'image',
  'gps',
  'other',
]

const GROUP_TAGS: Record<Exclude<ExifGroupId, 'other'>, string[]> = {
  camera: [
    'Make',
    'Model',
    'Software',
    'BodySerialNumber',
    'CameraOwnerName',
    'Artist',
    'Copyright',
  ],
  lens: [
    'LensMake',
    'LensModel',
    'LensInfo',
    'LensSerialNumber',
    'FocalLength',
    'FocalLengthIn35mmFormat',
  ],
  exposure: [
    'ExposureTime',
    'FNumber',
    'ISO',
    'ExposureProgram',
    'ExposureMode',
    'ExposureCompensation',
    'MeteringMode',
    'Flash',
    'WhiteBalance',
    'SceneCaptureType',
    'BrightnessValue',
    'ShutterSpeedValue',
    'ApertureValue',
  ],
  datetime: [
    'DateTimeOriginal',
    'CreateDate',
    'DateTimeDigitized',
    'ModifyDate',
    'OffsetTime',
    'OffsetTimeOriginal',
    'OffsetTimeDigitized',
    'SubSecTimeOriginal',
  ],
  image: [
    'ExifImageWidth',
    'ExifImageHeight',
    'ImageWidth',
    'ImageHeight',
    'Orientation',
    'XResolution',
    'YResolution',
    'ResolutionUnit',
    'ColorSpace',
    'ComponentsConfiguration',
    'YCbCrPositioning',
    'ExifVersion',
  ],
  gps: [
    'GPSLatitude',
    'GPSLatitudeRef',
    'GPSLongitude',
    'GPSLongitudeRef',
    'GPSAltitude',
    'GPSAltitudeRef',
    'GPSSpeed',
    'GPSImgDirection',
    'GPSDateStamp',
    'GPSTimeStamp',
    'latitude',
    'longitude',
  ],
}

const HIDDEN_TAGS = new Set<string>([
  'MakerNote',
  'UserComment',
  'PrintImageMatching',
  'ThumbnailOffset',
  'ThumbnailLength',
  // Raw GPS parts are replaced by the decimal latitude and longitude values.
  'GPSLatitude',
  'GPSLatitudeRef',
  'GPSLongitude',
  'GPSLongitudeRef',
])

const TAG_TO_GROUP = new Map<string, Exclude<ExifGroupId, 'other'>>(
  (Object.keys(GROUP_TAGS) as Exclude<ExifGroupId, 'other'>[]).flatMap((groupId) =>
    GROUP_TAGS[groupId].map((tag) => [tag, groupId] as const),
  ),
)

const asNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

const TAG_FORMATTERS: Record<string, ValueFormatter> = {
  ExposureTime: (value) => {
    const seconds = asNumber(value)

    return seconds === null ? null : formatExposureTime(seconds)
  },
  FNumber: (value) => {
    const fNumber = asNumber(value)

    return fNumber === null ? null : formatAperture(fNumber)
  },
  ISO: (value) => {
    const iso = asNumber(value)

    return iso === null ? null : `ISO ${iso}`
  },
  FocalLength: (value) => {
    const focalLength = asNumber(value)

    return focalLength === null ? null : formatFocalLength(focalLength)
  },
  FocalLengthIn35mmFormat: (value) => {
    const focalLength = asNumber(value)

    return focalLength === null ? null : `${formatFocalLength(focalLength)} (35 mm equivalent)`
  },
  ExposureCompensation: (value) => {
    const compensation = asNumber(value)

    return compensation === null ? null : formatExposureCompensation(compensation)
  },
  LensInfo: (value) =>
    Array.isArray(value) && value.every((item) => typeof item === 'number')
      ? formatLensInfo(value as number[])
      : formatGenericValue(value),
  GPSLatitude: (value) => formatGenericValue(value),
  GPSLongitude: (value) => formatGenericValue(value),
  latitude: (value) => {
    const latitude = asNumber(value)

    return latitude === null ? null : formatCoordinate(latitude, 'latitude')
  },
  longitude: (value) => {
    const longitude = asNumber(value)

    return longitude === null ? null : formatCoordinate(longitude, 'longitude')
  },
  GPSAltitude: (value) => {
    const altitude = asNumber(value)

    return altitude === null ? null : `${altitude.toFixed(1)} m`
  },
}

const TAG_LABELS: Record<string, string> = {
  ISO: 'ISO',
  FNumber: 'Aperture',
  ExifImageWidth: 'Width',
  ExifImageHeight: 'Height',
  ImageWidth: 'Width',
  ImageHeight: 'Height',
  FocalLengthIn35mmFormat: 'Focal Length (35 mm)',
  latitude: 'Latitude',
  longitude: 'Longitude',
  GPSAltitude: 'Altitude',
}

/**
 * Formats a single parsed tag value, preferring a tag specific formatter.
 */
function formatTagValue(key: string, value: unknown): string | null {
  const formatter = TAG_FORMATTERS[key]

  if (formatter) {
    return formatter(value) ?? formatGenericValue(value)
  }

  return formatGenericValue(value)
}

/**
 * Converts raw parsed EXIF data into ordered, display ready groups.
 */
export function groupExifData(raw: RawExifData): ExifGroup[] {
  const buckets = new Map<ExifGroupId, ExifEntry[]>()

  for (const [key, value] of Object.entries(raw)) {
    if (HIDDEN_TAGS.has(key)) {
      continue
    }

    const formatted = formatTagValue(key, value)

    if (formatted === null) {
      continue
    }

    const groupId = TAG_TO_GROUP.get(key) ?? 'other'
    const entries = buckets.get(groupId) ?? []

    entries.push({ key, label: TAG_LABELS[key] ?? humanizeTagName(key), value: formatted })
    buckets.set(groupId, entries)
  }

  return GROUP_ORDER.flatMap((groupId) => {
    const entries = buckets.get(groupId)

    if (!entries || entries.length === 0) {
      return []
    }

    const order = groupId === 'other' ? [] : GROUP_TAGS[groupId]

    if (order.length > 0) {
      entries.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
    } else {
      entries.sort((a, b) => a.label.localeCompare(b.label))
    }

    return [{ id: groupId, title: GROUP_TITLES[groupId], entries }]
  })
}

/**
 * Reads decimal GPS coordinates from parsed EXIF data, or null when missing or invalid.
 */
export function extractGps(raw: RawExifData): GpsCoordinates | null {
  const latitude = asNumber(raw.latitude)
  const longitude = asNumber(raw.longitude)

  if (latitude === null || longitude === null) {
    return null
  }

  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return null
  }

  return { latitude, longitude, altitude: asNumber(raw.GPSAltitude) }
}

/**
 * Builds an OpenStreetMap link for the given coordinates.
 */
export function buildOpenStreetMapUrl({ latitude, longitude }: GpsCoordinates): string {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=15/${latitude}/${longitude}`
}

/**
 * Builds a Google Maps link for the given coordinates.
 */
export function buildGoogleMapsUrl({ latitude, longitude }: GpsCoordinates): string {
  return `https://www.google.com/maps?q=${latitude},${longitude}`
}

/**
 * Serialises parsed EXIF data to pretty printed JSON, keeping Dates as local time and making binary data safe.
 */
export function exifToJson(raw: RawExifData): string {
  return JSON.stringify(
    raw,
    function (this: Record<string, unknown>, key: string, value: unknown) {
      // JSON.stringify calls Date#toJSON before the replacer, so read the original value from the holder.
      const original = this[key]

      if (original instanceof Date) {
        return Number.isNaN(original.getTime()) ? null : formatDateTime(original)
      }

      if (original instanceof Uint8Array) {
        return `[binary ${original.byteLength} bytes]`
      }

      return value
    },
    2,
  )
}
