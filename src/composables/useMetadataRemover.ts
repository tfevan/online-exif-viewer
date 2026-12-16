import { ref } from 'vue'
import { downloadBlob } from '@/utils/download'
import { MetadataRemovalError, removeMetadata } from '@/utils/metadata'

export type MetadataRemoverStatus = 'idle' | 'working' | 'done' | 'error'

export interface RemovalSummary {
  fileName: string
  removedBytes: number
}

/**
 * Removes metadata from an image file and downloads the cleaned copy, exposing state for the UI.
 */
export function useMetadataRemover() {
  const status = ref<MetadataRemoverStatus>('idle')
  const summary = ref<RemovalSummary | null>(null)
  const errorMessage = ref<string | null>(null)

  /**
   * Clears the result of a previous removal.
   */
  function reset(): void {
    status.value = 'idle'
    summary.value = null
    errorMessage.value = null
  }

  /**
   * Creates a metadata-free copy of the file and starts its download.
   */
  async function removeAndDownload(file: File): Promise<void> {
    status.value = 'working'
    summary.value = null
    errorMessage.value = null

    try {
      const cleaned = await removeMetadata(file)

      downloadBlob(cleaned.blob, cleaned.fileName)
      summary.value = {
        fileName: cleaned.fileName,
        removedBytes: Math.max(0, cleaned.originalSize - cleaned.cleanedSize),
      }
      status.value = 'done'
    } catch (error) {
      errorMessage.value =
        error instanceof MetadataRemovalError
          ? error.message
          : 'Something went wrong while removing the metadata.'
      status.value = 'error'
    }
  }

  return { status, summary, errorMessage, reset, removeAndDownload }
}
