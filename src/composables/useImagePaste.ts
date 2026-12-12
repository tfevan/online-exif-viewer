import { onBeforeUnmount, onMounted } from 'vue'

/**
 * Calls the handler with an image file whenever one is pasted anywhere on the page.
 */
export function useImagePaste(onImage: (file: File) => void): void {
  function handlePaste(event: ClipboardEvent): void {
    const files = Array.from(event.clipboardData?.files ?? [])
    const image = files.find((file) => file.type.startsWith('image/'))

    if (image) {
      onImage(image)
    }
  }

  onMounted(() => document.addEventListener('paste', handlePaste))
  onBeforeUnmount(() => document.removeEventListener('paste', handlePaste))
}
