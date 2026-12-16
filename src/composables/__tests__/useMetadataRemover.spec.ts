import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useMetadataRemover } from '@/composables/useMetadataRemover'
import { buildJpeg } from '@/utils/__tests__/fixtures'

const downloadMock = vi.hoisted(() => vi.fn<(blob: Blob, fileName: string) => void>())

vi.mock('@/utils/download', () => ({ downloadBlob: downloadMock }))

function jpegFile(name = 'photo.jpg'): File {
  return new File([buildJpeg() as BlobPart], name, { type: 'image/jpeg' })
}

describe('useMetadataRemover', () => {
  beforeEach(() => {
    downloadMock.mockReset()
  })

  it('starts idle', () => {
    const { status, summary, errorMessage } = useMetadataRemover()

    expect(status.value).toBe('idle')
    expect(summary.value).toBeNull()
    expect(errorMessage.value).toBeNull()
  })

  it('removes metadata, downloads the copy and reports the saved bytes', async () => {
    const { status, summary, removeAndDownload } = useMetadataRemover()

    await removeAndDownload(jpegFile('Holiday.JPG'))

    expect(status.value).toBe('done')
    expect(downloadMock).toHaveBeenCalledOnce()
    expect(downloadMock.mock.calls[0]?.[1]).toBe('Holiday-clean.jpg')
    expect(downloadMock.mock.calls[0]?.[0].type).toBe('image/jpeg')
    expect(summary.value?.fileName).toBe('Holiday-clean.jpg')
    expect(summary.value?.removedBytes).toBeGreaterThan(0)
  })

  it('reports unsupported files without downloading anything', async () => {
    const { status, errorMessage, removeAndDownload } = useMetadataRemover()

    await removeAndDownload(new File(['not an image'], 'notes.jpg', { type: 'image/jpeg' }))

    expect(status.value).toBe('error')
    expect(errorMessage.value).toContain('JPEG and PNG')
    expect(downloadMock).not.toHaveBeenCalled()
  })

  it('reports damaged files', async () => {
    const { status, errorMessage, removeAndDownload } = useMetadataRemover()
    const damaged = buildJpeg().subarray(0, 20)

    await removeAndDownload(new File([damaged as BlobPart], 'broken.jpg', { type: 'image/jpeg' }))

    expect(status.value).toBe('error')
    expect(errorMessage.value).toMatch(/damaged|unexpectedly/)
  })

  it('resets back to idle', async () => {
    const { status, summary, reset, removeAndDownload } = useMetadataRemover()

    await removeAndDownload(jpegFile())
    reset()

    expect(status.value).toBe('idle')
    expect(summary.value).toBeNull()
  })
})
