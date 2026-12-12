export const SUPPORTED_EXTENSIONS = [
  'jpg',
  'jpeg',
  'png',
  'tif',
  'tiff',
  'heic',
  'heif',
  'avif',
] as const

export const SUPPORTED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/tiff',
  'image/heic',
  'image/heif',
  'image/avif',
] as const

export const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024

export const FILE_INPUT_ACCEPT = [
  ...SUPPORTED_EXTENSIONS.map((extension) => `.${extension}`),
  ...SUPPORTED_MIME_TYPES,
].join(',')

/**
 * Returns the lower-cased extension of a file name without the dot.
 */
export function getFileExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.')

  return dotIndex === -1 ? '' : fileName.slice(dotIndex + 1).toLowerCase()
}

/**
 * Checks whether the file looks like an image format the EXIF parser understands.
 */
export function isSupportedImage(file: Pick<File, 'name' | 'type'>): boolean {
  const extension = getFileExtension(file.name)

  return (
    (SUPPORTED_EXTENSIONS as readonly string[]).includes(extension) ||
    (SUPPORTED_MIME_TYPES as readonly string[]).includes(file.type)
  )
}

/**
 * Returns a user-facing error message, or null when the file can be processed.
 */
export function validateImageFile(file: Pick<File, 'name' | 'type' | 'size'>): string | null {
  if (!isSupportedImage(file)) {
    return 'This file type is not supported. Try a JPEG, PNG, TIFF, HEIC or AVIF image.'
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'This file is larger than 100 MB. Please choose a smaller image.'
  }

  return null
}
