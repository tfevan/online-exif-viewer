import { computed, onScopeDispose, shallowRef, ref } from 'vue'
import exifr from 'exifr'
import type { ExifReaderStatus, ImageFileInfo, RawExifData } from '@/types/exif'
import { extractGps, groupExifData } from '@/utils/exif'
import { validateImageFile } from '@/utils/file'

const PARSE_OPTIONS = {
  tiff: true,
  exif: true,
  gps: true,
  interop: true,
  ifd1: false,
  xmp: false,
  icc: false,
  iptc: false,
  jfif: false,
  ihdr: false,
  makerNote: false,
  userComment: false,
  translateKeys: true,
  translateValues: true,
  reviveValues: true,
  sanitize: true,
  mergeOutput: true,
} as const

/**
 * Reads EXIF metadata from an image file and exposes reactive state for the UI.
 */
export function useExifReader() {
  const status = ref<ExifReaderStatus>('idle')
  const errorMessage = ref<string | null>(null)
  const file = shallowRef<File | null>(null)
  const fileInfo = shallowRef<ImageFileInfo | null>(null)
  const rawExif = shallowRef<RawExifData | null>(null)
  const previewUrl = ref<string | null>(null)

  let activeRequestId = 0

  const groups = computed(() => (rawExif.value ? groupExifData(rawExif.value) : []))
  const gps = computed(() => (rawExif.value ? extractGps(rawExif.value) : null))
  const hasExif = computed(() => groups.value.length > 0)

  function revokePreview(): void {
    if (previewUrl.value) {
      URL.revokeObjectURL(previewUrl.value)
      previewUrl.value = null
    }
  }

  /**
   * Clears the current file, preview and metadata.
   */
  function reset(): void {
    activeRequestId += 1
    revokePreview()
    status.value = 'idle'
    errorMessage.value = null
    file.value = null
    fileInfo.value = null
    rawExif.value = null
  }

  /**
   * Validates and parses a file, ignoring results of superseded requests.
   */
  async function readFile(selectedFile: File): Promise<void> {
    const requestId = ++activeRequestId
    const validationError = validateImageFile(selectedFile)

    revokePreview()
    rawExif.value = null

    if (validationError) {
      file.value = null
      fileInfo.value = null
      errorMessage.value = validationError
      status.value = 'error'

      return
    }

    file.value = selectedFile
    fileInfo.value = {
      name: selectedFile.name,
      type: selectedFile.type,
      size: selectedFile.size,
      lastModified: selectedFile.lastModified,
    }
    previewUrl.value = URL.createObjectURL(selectedFile)
    errorMessage.value = null
    status.value = 'loading'

    try {
      const parsed = (await exifr.parse(selectedFile, PARSE_OPTIONS)) as RawExifData | undefined

      if (requestId !== activeRequestId) {
        return
      }

      rawExif.value = parsed ?? {}
      status.value = 'success'
    } catch {
      if (requestId !== activeRequestId) {
        return
      }

      errorMessage.value = 'Could not read metadata from this file. It may be corrupted.'
      status.value = 'error'
    }
  }

  onScopeDispose(revokePreview)

  return {
    status,
    errorMessage,
    file,
    fileInfo,
    rawExif,
    previewUrl,
    groups,
    gps,
    hasExif,
    readFile,
    reset,
  }
}
