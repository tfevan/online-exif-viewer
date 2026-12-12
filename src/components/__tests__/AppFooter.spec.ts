import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AppFooter from '@/components/AppFooter.vue'

describe('AppFooter', () => {
  it('explains the privacy guarantee', () => {
    const wrapper = mount(AppFooter)

    expect(wrapper.text()).toContain('100% private — nothing is uploaded.')
    expect(wrapper.text()).toContain('entirely in your browser')
  })

  it('links the author name to the personal website', () => {
    const wrapper = mount(AppFooter)
    const link = wrapper.get('a[href="https://talhaf.com"]')

    expect(link.text()).toBe('Talha Faisal')
    expect(link.attributes('rel')).toContain('noopener')
    expect(wrapper.text()).toContain('© Talha Faisal 2026')
  })

  it('links to the GitHub repository', () => {
    const wrapper = mount(AppFooter)

    expect(wrapper.get('a[href="https://github.com/tfevan/online-exif-viewer"]').text()).toBe(
      'GitHub',
    )
  })
})
