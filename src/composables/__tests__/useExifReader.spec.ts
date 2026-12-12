import { effectScope } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useExifReader } from '@/composables/useExifReader'

const parseMock = vi.hoisted(() => vi.fn<(file: File, options?: unknown) => Promise<unknown>>())

vi.mock('exifr', () => ({ default: { parse: parseMock } }))

function createFile(name = 'photo.jpg', type = 'image/jpeg'): File {
  return new File(['data'], name, { type })
}

function setup() {
  const scope = effectScope()
  const reader = scope.run(() => useExifReader())!

  return { scope, reader }
}

describe('useExifReader', () => {
  beforeEach(() => {
    parseMock.mockReset()
    URL.createObjectURL = vi.fn<(object: Blob | MediaSource) => string>(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn<(url: string) => void>()
  })

  it('starts idle', () => {
    const { reader } = setup()

    expect(reader.status.value).toBe('idle')
    expect(reader.fileInfo.value).toBeNull()
    expect(reader.hasExif.value).toBe(false)
  })

  it('parses a valid file and exposes grouped data', async () => {
    parseMock.mockResolvedValue({ Make: 'Canon', latitude: 10, longitude: 20 })
    const { reader } = setup()

    await reader.readFile(createFile())

    expect(reader.status.value).toBe('success')
    expect(reader.previewUrl.value).toBe('blob:preview')
    expect(reader.fileInfo.value?.name).toBe('photo.jpg')
    expect(reader.hasExif.value).toBe(true)
    expect(reader.gps.value).toEqual({ latitude: 10, longitude: 20, altitude: null })
  })

  it('treats a missing result as an image without EXIF', async () => {
    parseMock.mockResolvedValue(undefined)
    const { reader } = setup()

    await reader.readFile(createFile())

    expect(reader.status.value).toBe('success')
    expect(reader.hasExif.value).toBe(false)
  })

  it('rejects unsupported files without parsing them', async () => {
    const { reader } = setup()

    await reader.readFile(createFile('notes.txt', 'text/plain'))

    expect(parseMock).not.toHaveBeenCalled()
    expect(reader.status.value).toBe('error')
    expect(reader.errorMessage.value).toContain('not supported')
    expect(reader.fileInfo.value).toBeNull()
  })

  it('reports parser failures', async () => {
    parseMock.mockRejectedValue(new Error('boom'))
    const { reader } = setup()

    await reader.readFile(createFile())

    expect(reader.status.value).toBe('error')
    expect(reader.errorMessage.value).toContain('Could not read metadata')
  })

  it('ignores results of superseded requests', async () => {
    let resolveFirst: (value: unknown) => void = () => {}

    parseMock
      .mockImplementationOnce(() => new Promise((resolve) => (resolveFirst = resolve)))
      .mockResolvedValueOnce({ Make: 'Second' })
    const { reader } = setup()

    const first = reader.readFile(createFile('first.jpg'))
    await reader.readFile(createFile('second.jpg'))
    resolveFirst({ Make: 'First' })
    await first

    expect(reader.fileInfo.value?.name).toBe('second.jpg')
    expect(reader.groups.value[0]?.entries[0]?.value).toBe('Second')
  })

  it('resets state and revokes the preview URL', async () => {
    parseMock.mockResolvedValue({ Make: 'Canon' })
    const { reader } = setup()

    await reader.readFile(createFile())
    reader.reset()

    expect(reader.status.value).toBe('idle')
    expect(reader.fileInfo.value).toBeNull()
    expect(reader.previewUrl.value).toBeNull()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview')
  })

  it('revokes the preview URL when its scope is disposed', async () => {
    parseMock.mockResolvedValue({})
    const { scope, reader } = setup()

    await reader.readFile(createFile())
    scope.stop()

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview')
  })
})
