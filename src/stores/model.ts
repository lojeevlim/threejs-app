// src/stores/modelStore.js
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useModelStore = defineStore('model', () => {
  const modelUrl = ref('/models/myModel.glb')
  const isLoaded = ref(false)

  const setModelUrl = (url: string) => {
    modelUrl.value = url
  }

  const setLoaded = (val: any) => {
    isLoaded.value = val
  }

  return {
    modelUrl,
    isLoaded,
    setModelUrl,
    setLoaded
  }
})
