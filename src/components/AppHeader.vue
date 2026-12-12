<script setup lang="ts">
import { APP_NAME, REPOSITORY_URL } from '@/config'
import { useTheme } from '@/composables/useTheme'

const { isDark, toggleTheme } = useTheme()

const logoUrl = `${import.meta.env.BASE_URL}favicon.svg`
</script>

<template>
  <header
    class="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80"
  >
    <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
      <div class="flex items-center gap-3">
        <img :src="logoUrl" alt="" class="size-8" width="32" height="32" />
        <span class="text-lg font-semibold tracking-tight">{{ APP_NAME }}</span>
      </div>

      <div class="flex items-center gap-2">
        <span
          class="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 sm:inline-flex dark:bg-emerald-950 dark:text-emerald-300"
        >
          <span class="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          100% private — nothing is uploaded
        </span>

        <a
          :href="REPOSITORY_URL"
          target="_blank"
          rel="noopener noreferrer"
          class="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          GitHub
        </a>

        <button
          type="button"
          class="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800"
          :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
          :aria-pressed="isDark"
          @click="toggleTheme"
        >
          <svg
            v-if="isDark"
            class="size-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" />
            <path
              d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            />
          </svg>
          <svg
            v-else
            class="size-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
          </svg>
        </button>
      </div>
    </div>
  </header>
</template>
