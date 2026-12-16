<script setup lang="ts">
import { computed, watch } from 'vue'
import { useMetadataRemover } from '@/composables/useMetadataRemover'
import { formatBytes } from '@/utils/format'
import { supportsMetadataRemoval } from '@/utils/metadata'

const props = defineProps<{ file: File }>()

const { status, summary, errorMessage, reset, removeAndDownload } = useMetadataRemover()

const isSupported = computed(() => supportsMetadataRemoval(props.file))
const isWorking = computed(() => status.value === 'working')

watch(() => props.file, reset)
</script>

<template>
  <section
    class="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    aria-labelledby="remove-metadata-title"
  >
    <h2 id="remove-metadata-title" class="text-sm font-semibold">Remove metadata</h2>
    <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
      Download a copy of this image without its EXIF, GPS location, camera details, thumbnail and
      other embedded data. The picture itself is not re-compressed, so the quality stays identical.
    </p>

    <p v-if="!isSupported" class="mt-3 text-sm text-amber-700 dark:text-amber-300" role="status">
      Metadata removal is available for JPEG and PNG images only.
    </p>

    <button
      v-else
      type="button"
      data-testid="remove-metadata"
      class="mt-3 w-full cursor-pointer rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-wait disabled:opacity-60"
      :disabled="isWorking"
      @click="removeAndDownload(file)"
    >
      {{ isWorking ? 'Removing…' : 'Remove metadata & download' }}
    </button>

    <p
      v-if="status === 'done' && summary"
      class="mt-3 text-sm text-emerald-700 dark:text-emerald-300"
      role="status"
    >
      <template v-if="summary.removedBytes > 0">
        Downloaded {{ summary.fileName }}. Removed {{ formatBytes(summary.removedBytes) }} of
        metadata.
      </template>
      <template v-else>
        Downloaded {{ summary.fileName }}. This image had no removable metadata, so the copy is
        identical.
      </template>
    </p>

    <p
      v-if="status === 'error' && errorMessage"
      class="mt-3 text-sm text-red-700 dark:text-red-300"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <p class="mt-3 text-xs text-slate-400 dark:text-slate-500">
      The photo's rotation is kept so it still displays upright. Colour profiles are kept too.
    </p>
  </section>
</template>
