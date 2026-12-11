import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import App from '../App.vue'

describe('App', () => {
  it('renders the application heading', () => {
    const wrapper = mount(App)

    expect(wrapper.find('h1').text()).toBe('EXIF Viewer')
  })
})
