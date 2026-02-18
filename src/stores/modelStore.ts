import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface Model {
  name: string
  path: string
  type: string
}

export const useModelStore = defineStore('model', () => {
  const currentModel = ref<Model | null>(null)

  const setCurrentModel = (model: Model) => {
    currentModel.value = model
  }

  const clearModel = () => {
    currentModel.value = null
  }

  return {
    currentModel,
    setCurrentModel,
    clearModel
  }
})
