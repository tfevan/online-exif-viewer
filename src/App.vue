<script setup lang="ts">
import AppFooter from '@/components/AppFooter.vue'
import AppHeader from '@/components/AppHeader.vue'
import DropZone from '@/components/DropZone.vue'
import ExifResults from '@/components/ExifResults.vue'
import ImagePreview from '@/components/ImagePreview.vue'
import RemoveMetadata from '@/components/RemoveMetadata.vue'
import { useExifReader } from '@/composables/useExifReader'
import { useImagePaste } from '@/composables/useImagePaste'

const {
  status,
  errorMessage,
  file,
  fileInfo,
  rawExif,
  previewUrl,
  groups,
  gps,
  hasExif,
  readFile,
  reset,
} = useExifReader()

useImagePaste(readFile)
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <AppHeader />

    <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <div
        v-if="errorMessage"
        class="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
        role="alert"
      >
        {{ errorMessage }}
      </div>

      <template v-if="fileInfo">
        <div class="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div class="space-y-4 lg:sticky lg:top-6 lg:self-start">
            <ImagePreview :url="previewUrl" :info="fileInfo" />
            <RemoveMetadata v-if="file && status === 'success'" :file="file" />
          </div>

          <div class="space-y-4">
            <div class="flex justify-end">
              <button
                type="button"
                data-testid="choose-another"
                class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                @click="reset"
              >
                Choose another image
              </button>
            </div>

            <p
              v-if="status === 'loading'"
              class="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
              role="status"
            >
              Reading metadata…
            </p>

            <ExifResults
              v-else-if="status === 'success' && hasExif && rawExif"
              :groups="groups"
              :gps="gps"
              :raw="rawExif"
              :file-name="fileInfo.name"
            />

            <div
              v-else-if="status === 'success'"
              class="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900"
              role="status"
            >
              <p class="font-semibold">No EXIF metadata found</p>
              <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                This image has no embedded metadata. Screenshots and images shared through social
                apps usually have it stripped.
              </p>
            </div>
          </div>
        </div>
      </template>

      <template v-else>
        <div class="mx-auto max-w-2xl">
          <h1 class="mb-2 text-center text-3xl font-bold tracking-tight sm:text-4xl">
            View image EXIF data
          </h1>
          <p class="mb-8 text-center text-slate-500 dark:text-slate-400">
            Drop a photo to instantly see camera settings, date, location and more. Everything runs
            in your browser.
          </p>
          <DropZone @file="readFile" />
        </div>
      </template>
    </main>

    <AppFooter />
  </div>
</template>
