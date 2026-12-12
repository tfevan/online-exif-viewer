<script setup lang="ts">
import { AUTHOR_NAME, AUTHOR_URL, COPYRIGHT_YEAR, REPOSITORY_URL } from '@/config'
</script>

<template>
  <footer class="border-t border-slate-200 dark:border-slate-800">
    <div
      class="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-sm sm:px-6 md:flex-row md:items-start md:justify-between"
    >
      <div class="flex max-w-xl items-start gap-2.5">
        <span class="mt-1.5 size-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
        <p class="text-slate-500 dark:text-slate-400">
          <strong class="font-medium text-slate-700 dark:text-slate-200">
            100% private - nothing is uploaded.
          </strong>
          Your image is read and processed entirely in your browser using the File API. It never
          leaves your device, and there is no tracking, no analytics and no server involved.
        </p>
      </div>

      <div
        class="flex shrink-0 items-center gap-4 text-slate-500 md:justify-end dark:text-slate-400"
      >
        <a
          :href="REPOSITORY_URL"
          target="_blank"
          rel="noopener noreferrer"
          class="font-medium hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:hover:text-slate-100"
        >
          GitHub
        </a>

        <p>
          ©
          <a
            :href="AUTHOR_URL"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium text-slate-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-200"
          >
            {{ AUTHOR_NAME }}
          </a>
          {{ COPYRIGHT_YEAR }}
        </p>
      </div>
    </div>
  </footer>
</template>
