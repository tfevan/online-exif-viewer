const BYTE_UNITS = ['B', 'KB', 'MB', 'GB'] as const

const MAX_INLINE_ARRAY_LENGTH = 16

/**
 * Formats a byte count as a human-readable size, e.g. 2.4 MB.
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B'
  }

  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), BYTE_UNITS.length - 1)
  const value = bytes / 1024 ** exponent

  return `${exponent === 0 ? value : value.toFixed(1)} ${BYTE_UNITS[exponent]}`
}

/**
 * Rounds a number to at most the given decimals and drops trailing zeros.
 */
export function formatNumber(value: number, maxDecimals = 4): string {
  if (Number.isInteger(value)) {
    return String(value)
  }

  return String(Number(value.toFixed(maxDecimals)))
}

/**
 * Formats an exposure time in seconds as a photographic shutter speed, e.g. 1/250 s.
 */
export function formatExposureTime(seconds: number): string {
  if (seconds <= 0) {
    return `${formatNumber(seconds)} s`
  }

  if (seconds < 1) {
    return `1/${Math.round(1 / seconds)} s`
  }

  return `${formatNumber(seconds, 1)} s`
}

/**
 * Formats an f-number as an aperture, e.g. f/2.8.
 */
export function formatAperture(fNumber: number): string {
  return `f/${formatNumber(fNumber, 1)}`
}

/**
 * Formats a focal length in millimetres, e.g. 35 mm.
 */
export function formatFocalLength(millimetres: number): string {
  return `${formatNumber(millimetres, 1)} mm`
}

/**
 * Formats an exposure compensation value with an explicit sign, e.g. +0.7 EV.
 */
export function formatExposureCompensation(value: number): string {
  const sign = value > 0 ? '+' : ''

  return `${sign}${formatNumber(value, 2)} EV`
}

/**
 * Formats a lens specification array [minFocal, maxFocal, minAperture, maxAperture].
 */
export function formatLensInfo(lensInfo: number[]): string {
  const [minFocal, maxFocal, minAperture, maxAperture] = lensInfo

  if (minFocal === undefined || maxFocal === undefined) {
    return lensInfo.map((value) => formatNumber(value)).join(', ')
  }

  const focal =
    minFocal === maxFocal
      ? formatFocalLength(minFocal)
      : `${formatNumber(minFocal, 1)}–${formatFocalLength(maxFocal)}`

  if (!minAperture) {
    return focal
  }

  const aperture =
    maxAperture && maxAperture !== minAperture
      ? `${formatAperture(minAperture)}–${formatNumber(maxAperture, 1)}`
      : formatAperture(minAperture)

  return `${focal} ${aperture}`
}

/**
 * Formats a date as YYYY-MM-DD HH:mm:ss in local time.
 */
export function formatDateTime(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    return 'Invalid date'
  }

  const pad = (value: number): string => String(value).padStart(2, '0')
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`

  return `${day} ${time}`
}

/**
 * Formats a decimal coordinate with a hemisphere letter, e.g. 23.810332° N.
 */
export function formatCoordinate(value: number, axis: 'latitude' | 'longitude'): string {
  const hemisphere = axis === 'latitude' ? (value >= 0 ? 'N' : 'S') : value >= 0 ? 'E' : 'W'

  return `${Math.abs(value).toFixed(6)}° ${hemisphere}`
}

/**
 * Formats a [degrees, minutes, seconds] array as a DMS string, e.g. 23° 48' 37.2".
 */
export function formatDms(dms: number[]): string {
  const [degrees = 0, minutes = 0, seconds = 0] = dms

  return `${formatNumber(degrees, 0)}° ${formatNumber(minutes, 0)}' ${formatNumber(seconds, 2)}"`
}

/**
 * Converts a PascalCase EXIF tag name into a readable label, e.g. DateTimeOriginal → Date Time Original.
 */
export function humanizeTagName(tagName: string): string {
  return tagName
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/^./, (firstCharacter) => firstCharacter.toUpperCase())
    .trim()
}

/**
 * Converts any parsed EXIF value into a display string, or null when it has nothing to show.
 */
export function formatGenericValue(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value === 'string') {
    const trimmed = value.replace(/\0/g, '').trim()

    return trimmed === '' ? null : trimmed
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? formatNumber(value) : null
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
  }

  if (value instanceof Date) {
    return formatDateTime(value)
  }

  if (value instanceof Uint8Array || value instanceof ArrayBuffer) {
    return `Binary data (${formatBytes(value.byteLength)})`
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return null
    }

    if (value.length > MAX_INLINE_ARRAY_LENGTH) {
      return `${value.length} values`
    }

    return value.map((item) => formatGenericValue(item) ?? '—').join(', ')
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return String(value)
}
