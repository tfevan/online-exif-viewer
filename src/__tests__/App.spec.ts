import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App.vue'
import { buildJpeg } from '@/utils/__tests__/fixtures'

const parseMock = vi.hoisted(() => vi.fn<(file: File, options?: unknown) => Promise<unknown>>())

const downloadMock = vi.hoisted(() => vi.fn<(blob: Blob, fileName: string) => void>())

vi.mock('exifr', () => ({ default: { parse: parseMock } }))
vi.mock('@/utils/download', () => ({ downloadBlob: downloadMock }))

async function selectFile(wrapper: ReturnType<typeof mount>, file: File): Promise<void> {
  const input = wrapper.get('input[type="file"]')

  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
  await flushPromises()
}

describe('App', () => {
  beforeEach(() => {
    parseMock.mockReset()
    downloadMock.mockReset()
    URL.createObjectURL = vi.fn<(object: Blob | MediaSource) => string>(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn<(url: string) => void>()
  })

  it('shows the drop zone first', () => {
    const wrapper = mount(App)

    expect(wrapper.text()).toContain('Drag & drop an image here')
    expect(wrapper.text()).toContain('100% private')
  })

  it('shows metadata after a file is selected', async () => {
    parseMock.mockResolvedValue({ Make: 'Canon', Model: 'EOS R5', ISO: 400 })
    const wrapper = mount(App)

    await selectFile(wrapper, new File(['x'], 'photo.jpg', { type: 'image/jpeg' }))

    expect(wrapper.text()).toContain('photo.jpg')
    expect(wrapper.text()).toContain('Canon')
    expect(wrapper.text()).toContain('ISO 400')
  })

  it('filters tags with the search box', async () => {
    parseMock.mockResolvedValue({ Make: 'Canon', ISO: 400 })
    const wrapper = mount(App)

    await selectFile(wrapper, new File(['x'], 'photo.jpg', { type: 'image/jpeg' }))
    await wrapper.get('input[type="search"]').setValue('canon')

    expect(wrapper.text()).toContain('Canon')
    expect(wrapper.text()).not.toContain('ISO 400')
  })

  it('explains when an image has no EXIF data', async () => {
    parseMock.mockResolvedValue(undefined)
    const wrapper = mount(App)

    await selectFile(wrapper, new File(['x'], 'shot.png', { type: 'image/png' }))

    expect(wrapper.text()).toContain('No EXIF metadata found')
  })

  it('shows an error for unsupported files', async () => {
    const wrapper = mount(App)

    await selectFile(wrapper, new File(['x'], 'notes.txt', { type: 'text/plain' }))

    expect(wrapper.get('[role="alert"]').text()).toContain('not supported')
  })

  it('returns to the drop zone when resetting', async () => {
    parseMock.mockResolvedValue({ Make: 'Canon' })
    const wrapper = mount(App)

    await selectFile(wrapper, new File(['x'], 'photo.jpg', { type: 'image/jpeg' }))
    await wrapper.get('[data-testid="choose-another"]').trigger('click')

    expect(wrapper.text()).toContain('Drag & drop an image here')
  })

  it('removes metadata and downloads a clean copy of a JPEG', async () => {
    parseMock.mockResolvedValue({ Make: 'Canon' })
    const wrapper = mount(App)

    await selectFile(
      wrapper,
      new File([buildJpeg() as BlobPart], 'photo.jpg', { type: 'image/jpeg' }),
    )
    await wrapper.get('[data-testid="remove-metadata"]').trigger('click')
    await flushPromises()

    expect(downloadMock).toHaveBeenCalledTimes(1)
    expect(downloadMock.mock.calls[0]?.[1]).toBe('photo-clean.jpg')
    expect(wrapper.text()).toContain('Downloaded photo-clean.jpg')
  })

  it('does not offer metadata removal for unsupported formats', async () => {
    parseMock.mockResolvedValue({ Make: 'Canon' })
    const wrapper = mount(App)

    await selectFile(wrapper, new File(['x'], 'scan.tiff', { type: 'image/tiff' }))

    expect(wrapper.find('[data-testid="remove-metadata"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('JPEG and PNG images only')
  })
})
