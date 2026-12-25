import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { dictionary, type Language } from '../locales'

export const useLangStore = defineStore('lang', () => {
  const savedLang = typeof localStorage !== 'undefined' ? localStorage.getItem('platform_lang') : null
  const currentLang = ref<Language>((savedLang as Language) === 'km' ? 'km' : 'en')

  function setLang(lang: Language) {
    currentLang.value = lang
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('platform_lang', lang)
    }
  }

  function toggleLang() {
    setLang(currentLang.value === 'en' ? 'km' : 'en')
  }

  const t = computed(() => dictionary[currentLang.value])

  return {
    currentLang,
    setLang,
    toggleLang,
    t
  }
})
