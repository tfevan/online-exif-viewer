<script setup lang="ts">
import type { ExifGroup } from '@/types/exif'

defineProps<{ group: ExifGroup }>()
</script>

<template>
  <section
    class="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    :aria-labelledby="`exif-group-${group.id}`"
  >
    <h2
      :id="`exif-group-${group.id}`"
      class="border-b border-slate-200 px-4 py-3 text-sm font-semibold tracking-wide text-slate-700 uppercase dark:border-slate-800 dark:text-slate-300"
    >
      {{ group.title }}
      <span class="ml-1 font-normal text-slate-400">({{ group.entries.length }})</span>
    </h2>

    <dl class="divide-y divide-slate-100 dark:divide-slate-800">
      <div
        v-for="entry in group.entries"
        :key="entry.key"
        class="grid gap-1 px-4 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-4"
      >
        <dt class="text-slate-500 dark:text-slate-400">{{ entry.label }}</dt>
        <dd class="font-mono break-words">{{ entry.value }}</dd>
      </div>
    </dl>
  </section>
</template>
