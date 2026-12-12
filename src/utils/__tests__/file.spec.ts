import { describe, expect, it } from 'vitest'
import {
  MAX_FILE_SIZE_BYTES,
  getFileExtension,
  isSupportedImage,
  validateImageFile,
} from '@/utils/file'

describe('getFileExtension', () => {
  it('returns the lower-cased extension', () => {
    expect(getFileExtension('photo.JPG')).toBe('jpg')
    expect(getFileExtension('archive.tar.gz')).toBe('gz')
  })

  it('returns an empty string when there is no extension', () => {
    expect(getFileExtension('README')).toBe('')
  })
})

describe('isSupportedImage', () => {
  it('accepts supported extensions and MIME types', () => {
    expect(isSupportedImage({ name: 'a.heic', type: '' })).toBe(true)
    expect(isSupportedImage({ name: 'blob', type: 'image/png' })).toBe(true)
  })

  it('rejects unsupported files', () => {
    expect(isSupportedImage({ name: 'notes.txt', type: 'text/plain' })).toBe(false)
  })
})

describe('validateImageFile', () => {
  it('returns null for a valid file', () => {
    expect(validateImageFile({ name: 'a.jpg', type: 'image/jpeg', size: 1024 })).toBeNull()
  })

  it('reports unsupported types', () => {
    expect(validateImageFile({ name: 'a.txt', type: 'text/plain', size: 10 })).toContain(
      'not supported',
    )
  })

  it('reports files that are too large', () => {
    const result = validateImageFile({
      name: 'a.jpg',
      type: 'image/jpeg',
      size: MAX_FILE_SIZE_BYTES + 1,
    })

    expect(result).toContain('100 MB')
  })
})
