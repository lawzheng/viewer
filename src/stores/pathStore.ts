import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface PathPoint {
  longitude: number
  latitude: number
  height: number
  heading: number
  pitch: number
  roll: number
  duration: number
}

export const usePathStore = defineStore('path', () => {
  const pathPoints = ref<PathPoint[]>([])

  const addPoint = (point: PathPoint) => {
    pathPoints.value.push(point)
  }

  const removePoint = (index: number) => {
    pathPoints.value.splice(index, 1)
  }

  const updatePoint = (index: number, point: PathPoint) => {
    pathPoints.value[index] = point
  }

  const clearPath = () => {
    pathPoints.value = []
  }

  const getPathPoints = () => {
    return pathPoints.value
  }

  return {
    pathPoints,
    addPoint,
    removePoint,
    updatePoint,
    clearPath,
    getPathPoints
  }
})
