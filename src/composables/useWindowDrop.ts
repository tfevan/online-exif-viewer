import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * Tracks files dragged over the window and calls the handler with the first dropped file.
 */
export function useWindowDrop(onFile: (file: File) => void) {
  const isDragging = ref(false)
  let dragDepth = 0

  function hasFiles(event: DragEvent): boolean {
    return Array.from(event.dataTransfer?.types ?? []).includes('Files')
  }

  function handleDragEnter(event: DragEvent): void {
    if (!hasFiles(event)) {
      return
    }

    event.preventDefault()
    dragDepth += 1
    isDragging.value = true
  }

  function handleDragOver(event: DragEvent): void {
    if (!hasFiles(event)) {
      return
    }

    // Required so the browser allows the drop instead of opening the file.
    event.preventDefault()
  }

  function handleDragLeave(event: DragEvent): void {
    if (!hasFiles(event)) {
      return
    }

    dragDepth = Math.max(0, dragDepth - 1)
    isDragging.value = dragDepth > 0
  }

  function handleDrop(event: DragEvent): void {
    if (!hasFiles(event)) {
      return
    }

    event.preventDefault()
    dragDepth = 0
    isDragging.value = false

    const file = event.dataTransfer?.files[0]

    if (file) {
      onFile(file)
    }
  }

  onMounted(() => {
    window.addEventListener('dragenter', handleDragEnter)
    window.addEventListener('dragover', handleDragOver)
    window.addEventListener('dragleave', handleDragLeave)
    window.addEventListener('drop', handleDrop)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('dragenter', handleDragEnter)
    window.removeEventListener('dragover', handleDragOver)
    window.removeEventListener('dragleave', handleDragLeave)
    window.removeEventListener('drop', handleDrop)
  })

  return { isDragging }
}
