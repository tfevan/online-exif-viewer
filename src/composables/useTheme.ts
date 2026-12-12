import { ref } from 'vue'

const STORAGE_KEY = 'exif-viewer:theme'

const isDark = ref(document.documentElement.classList.contains('dark'))

/**
 * Provides a persisted dark mode toggle that syncs with the root element class.
 */
export function useTheme() {
  /**
   * Switches between light and dark themes and remembers the choice.
   */
  function toggleTheme(): void {
    isDark.value = !isDark.value
    document.documentElement.classList.toggle('dark', isDark.value)

    try {
      localStorage.setItem(STORAGE_KEY, isDark.value ? 'dark' : 'light')
    } catch {
      // Storage can be unavailable (private mode); the theme still applies for this session.
    }
  }

  return { isDark, toggleTheme }
}
