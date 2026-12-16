<script setup lang="ts">
import { ref, watch } from 'vue'
import type { ImageFileInfo } from '@/types/exif'
import { formatBytes } from '@/utils/format'

const props = defineProps<{
  url: string | null
  info: ImageFileInfo
}>()

const previewFailed = ref(false)

watch(
  () => props.url,
  () => {
    previewFailed.value = false
  },
)
</script>

<template>
  <section
    class="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    aria-label="Image preview"
  >
    <div class="flex min-h-64 items-center justify-center bg-slate-100 p-3 dark:bg-slate-950">
      <img
        v-if="url && !previewFailed"
        :src="url"
        :alt="`Preview of ${info.name}`"
        class="max-h-96 w-auto max-w-full rounded-lg object-contain"
        @error="previewFailed = true"
      />
      <p v-else class="px-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Preview is not available for this format in your browser, but the metadata can still be
        read.
      </p>
    </div>

    <div class="space-y-3 p-4">
      <div>
        <p class="truncate font-medium" :title="info.name">{{ info.name }}</p>
        <p class="text-sm text-slate-500 dark:text-slate-400">
          {{ info.type || 'Unknown type' }} · {{ formatBytes(info.size) }}
        </p>
      </div>
    </div>
  </section>
</template>
