import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AppFooter from '@/components/AppFooter.vue'

describe('AppFooter', () => {
  it('states the privacy promise in the summary', () => {
    const wrapper = mount(AppFooter)

    expect(wrapper.get('summary').text()).toContain(
      '100% private - your images never leave your device.',
    )
  })

  it('keeps the privacy policy collapsed until opened', () => {
    const wrapper = mount(AppFooter)

    expect(wrapper.get('details').attributes('open')).toBeUndefined()
    expect(wrapper.get('[data-testid="privacy-details"]').text()).toContain(
      'entirely inside your browser',
    )
  })

  it('links the author name to the personal website', () => {
    const wrapper = mount(AppFooter)
    const link = wrapper.get('a[href^="https://talhaf.com"]')

    expect(link.text()).toBe('Talha Faisal')
    expect(link.attributes('rel')).toContain('noopener')
    expect(wrapper.get('summary').text()).toContain('©')
    expect(wrapper.get('summary').text()).toContain(String(new Date().getFullYear()))
  })

  it('links to the GitHub repository', () => {
    const wrapper = mount(AppFooter)

    expect(wrapper.get('a[href="https://github.com/tfevan/online-exif-viewer"]').text()).toBe(
      'GitHub',
    )
  })
})
