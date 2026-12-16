<script setup lang="ts">
import { AUTHOR_NAME, AUTHOR_URL, REPOSITORY_URL } from '@/config'

const year = new Date().getFullYear()
</script>

<template>
  <footer
    class="border-t border-slate-200 bg-white/80 px-4 py-3 text-xs text-slate-500 sm:px-6 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400"
  >
    <details class="group mx-auto max-w-6xl">
      <summary
        class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 rounded focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none"
      >
        <span class="flex items-center gap-2">
          <svg
            class="size-4 text-emerald-600 dark:text-emerald-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <rect x="4" y="11" width="16" height="9" rx="2" />
            <path stroke-linecap="round" d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          <span class="font-medium text-slate-700 dark:text-slate-300">
            100% private - your images never leave your device.
          </span>
          <span class="text-indigo-600 underline group-open:hidden dark:text-indigo-400">
            Learn more
          </span>
        </span>

        <span class="flex flex-wrap items-center gap-x-4">
          <a
            :href="REPOSITORY_URL"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium hover:text-slate-900 hover:underline dark:hover:text-slate-100"
            @click.stop
          >
            GitHub
          </a>
          <span>
            <span class="mr-1">&copy;</span>
            <a
              :href="AUTHOR_URL"
              target="_blank"
              rel="author noopener"
              class="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              @click.stop
              >{{ AUTHOR_NAME }}</a
            >
            <span class="ml-1">{{ year }}</span>
          </span>
        </span>
      </summary>

      <div class="mt-3 max-w-3xl space-y-2 leading-relaxed" data-testid="privacy-details">
        <p>
          <strong class="font-semibold text-slate-700 dark:text-slate-300">Privacy policy.</strong>
          Your images are opened and read entirely inside your browser. They are never uploaded,
          stored, logged or shared, and no server of ours ever receives them. There are no accounts,
          cookies, analytics or trackers, and the app makes no network requests with your files. The
          metadata you see, including any GPS location, is shown only on your own screen.
        </p>
        <p>
          Copying or downloading the JSON, and removing metadata from an image, also happen locally
          on your device.
        </p>
        <p>
          If a photo contains a location, the OpenStreetMap and Google Maps links open those sites
          in a new tab only when you click them, and they will then receive those coordinates.
          Copying or downloading the JSON happens locally on your device.
        </p>
        <p>
          The only thing saved on your device is your light or dark theme choice. Choosing another
          image or closing the tab discards everything that was loaded. This site is hosted on
          GitHub Pages, which may keep standard server logs under its own privacy policy.
        </p>
      </div>
    </details>
  </footer>
</template>
