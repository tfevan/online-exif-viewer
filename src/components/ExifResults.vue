<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import ExifGroupCard from '@/components/ExifGroupCard.vue'
import type { ExifGroup, GpsCoordinates, RawExifData } from '@/types/exif'
import { buildGoogleMapsUrl, buildOpenStreetMapUrl, exifToJson } from '@/utils/exif'
import { formatCoordinate } from '@/utils/format'

const props = defineProps<{
  groups: ExifGroup[]
  gps: GpsCoordinates | null
  raw: RawExifData
  fileName: string
}>()

const query = ref('')
const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined

const filteredGroups = computed<ExifGroup[]>(() => {
  const term = query.value.trim().toLowerCase()

  if (term === '') {
    return props.groups
  }

  return props.groups.flatMap((group) => {
    const entries = group.entries.filter(
      (entry) =>
        entry.label.toLowerCase().includes(term) ||
        entry.key.toLowerCase().includes(term) ||
        entry.value.toLowerCase().includes(term),
    )

    return entries.length > 0 ? [{ ...group, entries }] : []
  })
})

const totalTags = computed(() => props.groups.reduce((sum, group) => sum + group.entries.length, 0))

async function copyJson(): Promise<void> {
  try {
    await navigator.clipboard.writeText(exifToJson(props.raw))
    copied.value = true
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {
    copied.value = false
  }
}

function downloadJson(): void {
  const blob = new Blob([exifToJson(props.raw)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const baseName = props.fileName.replace(/\.[^.]+$/, '') || 'image'

  link.href = url
  link.download = `${baseName}-exif.json`
  link.click()
  URL.revokeObjectURL(url)
}

onBeforeUnmount(() => clearTimeout(copiedTimer))
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="text-lg font-semibold">Metadata</h2>
        <p class="text-sm text-slate-500 dark:text-slate-400">{{ totalTags }} tags found</p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-slate-700 dark:hover:bg-slate-800"
          @click="copyJson"
        >
          {{ copied ? 'Copied!' : 'Copy JSON' }}
        </button>
        <button
          type="button"
          class="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          @click="downloadJson"
        >
          Download JSON
        </button>
      </div>
    </div>

    <div
      v-if="gps"
      class="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/40"
    >
      <p class="text-sm font-semibold text-indigo-900 dark:text-indigo-200">
        This photo contains a GPS location
      </p>
      <p class="mt-1 font-mono text-sm text-indigo-800 dark:text-indigo-300">
        {{ formatCoordinate(gps.latitude, 'latitude') }},
        {{ formatCoordinate(gps.longitude, 'longitude') }}
      </p>
      <div class="mt-3 flex flex-wrap gap-3 text-sm font-medium">
        <a
          :href="buildOpenStreetMapUrl(gps)"
          target="_blank"
          rel="noopener noreferrer"
          class="text-indigo-700 underline underline-offset-2 dark:text-indigo-300"
        >
          Open in OpenStreetMap
        </a>
        <a
          :href="buildGoogleMapsUrl(gps)"
          target="_blank"
          rel="noopener noreferrer"
          class="text-indigo-700 underline underline-offset-2 dark:text-indigo-300"
        >
          Open in Google Maps
        </a>
      </div>
    </div>

    <label class="block">
      <span class="sr-only">Search metadata tags</span>
      <input
        v-model="query"
        type="search"
        placeholder="Search tags, e.g. ISO, lens, 2024…"
        class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-slate-700 dark:bg-slate-900"
      />
    </label>

    <p
      v-if="filteredGroups.length === 0"
      class="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
      role="status"
    >
      No tags match “{{ query }}”.
    </p>

    <ExifGroupCard v-for="group in filteredGroups" :key="group.id" :group="group" />
  </div>
</template>
