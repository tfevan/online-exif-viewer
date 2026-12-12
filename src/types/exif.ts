export type ExifGroupId = 'camera' | 'lens' | 'exposure' | 'datetime' | 'image' | 'gps' | 'other'

export type RawExifData = Record<string, unknown>

export type ExifReaderStatus = 'idle' | 'loading' | 'success' | 'error'

export interface ExifEntry {
  key: string
  label: string
  value: string
}

export interface ExifGroup {
  id: ExifGroupId
  title: string
  entries: ExifEntry[]
}

export interface GpsCoordinates {
  latitude: number
  longitude: number
  altitude: number | null
}

export interface ImageFileInfo {
  name: string
  type: string
  size: number
  lastModified: number
}
