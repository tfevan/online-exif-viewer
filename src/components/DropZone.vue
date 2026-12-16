<script setup lang="ts">
import { ref } from 'vue'
import { useWindowDrop } from '@/composables/useWindowDrop'
import { FILE_INPUT_ACCEPT } from '@/utils/file'

const emit = defineEmits<{ file: [file: File] }>()

const fileInput = ref<HTMLInputElement | null>(null)

const { isDragging } = useWindowDrop((file) => emit('file', file))

function openFilePicker(): void {
  fileInput.value?.click()
}

function handleFileChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]

  if (file) {
    emit('file', file)
  }

  // Allows selecting the same file again after a reset.
  input.value = ''
}
</script>

<template>
  <div>
    <button
      type="button"
      class="flex w-full cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed px-6 py-16 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 sm:py-24"
      :class="
        isDragging
          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40'
          : 'border-slate-300 bg-white hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-500'
      "
      @click="openFilePicker"
    >
      <svg
        class="size-12 text-indigo-500"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 16V4m0 0L8 8m4-4 4 4" />
        <path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
      </svg>

      <span class="text-xl font-semibold">
        {{ isDragging ? 'Drop your image to read its EXIF data' : 'Drag & drop an image here' }}
      </span>

      <span class="text-sm text-slate-500 dark:text-slate-400">
        or click to browse, or paste with Ctrl+V — JPEG, PNG, TIFF, HEIC, AVIF
      </span>
    </button>

    <input
      ref="fileInput"
      type="file"
      class="sr-only"
      tabindex="-1"
      aria-hidden="true"
      :accept="FILE_INPUT_ACCEPT"
      @change="handleFileChange"
    />
  </div>
</template>
