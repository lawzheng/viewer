<template>
  <div class="cesium-map" ref="container"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as TWEEN from '@tweenjs/tween.js'

const emit = defineEmits<{
  cameraChanged: [position: any]
  ready: [viewer: any]
}>()

const container = ref<HTMLDivElement>()
let viewer: any = null
let isRoaming = false
let mediaRecorder: any = null
let recordedChunks: any[] = []

// 初始化地图
onMounted(async () => {
  try {
    // 动态导入Cesium
    const Cesium = await import('cesium')
    const cesium = (window as any).Cesium = Cesium.default

    if (!cesium) {
      console.error('Cesium未加载')
      return
    }

    // 配置Cesium访问令牌
    cesium.Ion.defaultAccessToken = 'your-access-token-here'

    // 创建Viewer
    viewer = new cesium.Viewer(container.value!, {
      animation: false,
      timeline: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      baseLayerPicker: false,
      fullscreenButton: false,
      vrButton: false,
      infoBox: false,
      selectionIndicator: false,
      shadows: true,
      requestRenderMode: true,
      maximumRenderTimeChange: Infinity
    })

    // 设置初始位置（北京天安门）
    viewer.camera.setView({
      destination: cesium.Cartesian3.fromDegrees(116.403874, 39.915168, 1000),
      orientation: {
        heading: cesium.Math.toRadians(0),
        pitch: cesium.Math.toRadians(-30),
        roll: 0
      }
    })

    // 监听相机变化
    viewer.camera.changed.addEventListener(() => {
      const position = getCurrentCameraPosition()
      if (position) {
        emit('cameraChanged', position)
      }
    })

    emit('ready', viewer)
    
    // 启动动画循环
    animate()

    console.log('Cesium地图初始化成功')
  } catch (error) {
    console.error('初始化失败:', error)
  }
})

onUnmounted(() => {
  if (viewer) {
    viewer.destroy()
  }
})

// 动画循环
const animate = () => {
  requestAnimationFrame(animate)
  TWEEN.update()
  if (viewer) {
    viewer.scene.requestRender()
  }
}

// 获取当前相机位置
const getCurrentCameraPosition = () => {
  if (!viewer) return null

  const Cesium = (window as any).Cesium
  const position = viewer.camera.position
  const cartographic = Cesium.Cartographic.fromCartesian(position)
  
  return {
    longitude: Cesium.Math.toDegrees(cartographic.longitude),
    latitude: Cesium.Math.toDegrees(cartographic.latitude),
    height: cartographic.height,
    heading: Cesium.Math.toDegrees(viewer.camera.heading),
    pitch: Cesium.Math.toDegrees(viewer.camera.pitch),
    roll: Cesium.Math.toDegrees(viewer.camera.roll)
  }
}

// 加载模型
const loadModel = (filePath: string) => {
  if (!viewer) return

  const Cesium = (window as any).Cesium
  
  // 移除现有模型
  viewer.entities.removeAll()

  try {
    const entity = viewer.entities.add({
      name: '3D Model',
      position: Cesium.Cartesian3.fromDegrees(116.403874, 39.915168, 0),
      model: {
        uri: filePath,
        scale: 10,
        minimumPixelSize: 128
      }
    })

    // 飞向模型
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(116.403874, 39.915168, 200),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-45),
        roll: 0
      },
      duration: 2
    })

    console.log('模型加载成功:', filePath)
  } catch (error) {
    console.error('模型加载失败:', error)
  }
}

// 开始路径漫游
const startRoaming = (pathPoints: any[], speed: number = 1) => {
  if (!viewer || isRoaming || pathPoints.length < 2) return

  isRoaming = true
  const Cesium = (window as any).Cesium
  
  let currentIndex = 0
  const moveToNextPoint = () => {
    if (currentIndex >= pathPoints.length - 1) {
      isRoaming = false
      console.log('漫游完成')
      return
    }

    const startPoint = pathPoints[currentIndex]
    const endPoint = pathPoints[currentIndex + 1]
    
    // 起始位置
    const startCartesian = Cesium.Cartesian3.fromDegrees(
      startPoint.longitude,
      startPoint.latitude,
      startPoint.height
    )
    
    // 结束位置
    const endCartesian = Cesium.Cartesian3.fromDegrees(
      endPoint.longitude,
      endPoint.latitude,
      endPoint.height
    )
    
    // 创建补间动画
    new TWEEN.Tween({ t: 0 })
      .to({ t: 1 }, (endPoint.duration || 2000) / speed)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate((object: any) => {
        const t = object.t
        
        // 插值计算位置
        const currentCartesian = Cesium.Cartesian3.lerp(
          startCartesian,
          endCartesian,
          t,
          new Cesium.Cartesian3()
        )
        
        // 插值计算方向
        const heading = Cesium.Math.lerp(
          Cesium.Math.toRadians(startPoint.heading),
          Cesium.Math.toRadians(endPoint.heading),
          t
        )
        const pitch = Cesium.Math.lerp(
          Cesium.Math.toRadians(startPoint.pitch),
          Cesium.Math.toRadians(endPoint.pitch),
          t
        )
        const roll = Cesium.Math.lerp(
          Cesium.Math.toRadians(startPoint.roll),
          Cesium.Math.toRadians(endPoint.roll),
          t
        )
        
        // 更新相机
        viewer.camera.position = currentCartesian
        viewer.camera.heading = heading
        viewer.camera.pitch = pitch
        viewer.camera.roll = roll
      })
      .onComplete(() => {
        currentIndex++
        moveToNextPoint()
      })
      .start()
  }
  
  // 开始第一个路径点
  moveToNextPoint()
}

// 导出视频
const exportVideo = async (
  filePath: string,
  options: {
    resolution: string
    fps: number
    onProgress?: (progress: number) => void
    onComplete?: () => void
    onError?: (error: any) => void
  }
) => {
  if (!viewer) {
    options.onError?.(new Error('Viewer未初始化'))
    return
  }

  try {
    // 分辨率配置
    const resolutions: any = {
      '480p': { width: 854, height: 480 },
      '720p': { width: 1280, height: 720 },
      '1080p': { width: 1920, height: 1080 },
      '2k': { width: 2560, height: 1440 },
      '4k': { width: 3840, height: 2160 }
    }
    
    const { width, height } = resolutions[options.resolution] || resolutions['1080p']
    
    options.onProgress?.(10)
    
    // 开始录制
    const canvas = viewer.canvas as HTMLCanvasElement
    const stream = canvas.captureStream(options.fps)
    mediaRecorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: width * height * 2 // 估算码率
    })
    
    recordedChunks = []
    
    mediaRecorder.ondataavailable = (event: any) => {
      if (event.data && event.data.size > 0) {
        recordedChunks.push(event.data)
      }
    }
    
    mediaRecorder.onstop = async () => {
      options.onProgress?.(80)
      
      try {
        const blob = new Blob(recordedChunks, { type: 'video/webm' })
        
        // 这里需要使用FFmpeg将webm转换为mp4
        // 由于这是浏览器端，实际实现需要Electron主进程处理
        // 这里我们只演示流程
        
        options.onProgress?.(100)
        options.onComplete?.()
      } catch (error) {
        options.onError?.(error)
      }
    }
    
    mediaRecorder.start(100) // 每100ms保存一次数据
    options.onProgress?.(20)
    
    // 模拟录制过程
    const duration = 5000 // 假设5秒
    const startTime = Date.now()
    
    const updateProgress = () => {
      const elapsed = Date.now() - startTime
      const progress = 20 + (elapsed / duration) * 60
      
      if (elapsed < duration) {
        options.onProgress?.(progress)
        requestAnimationFrame(updateProgress)
      } else {
        mediaRecorder?.stop()
      }
    }
    
    updateProgress()
  } catch (error) {
    options.onError?.(error)
  }
}

// 暴露方法
defineExpose({
  viewer,
  getCurrentCameraPosition,
  loadModel,
  startRoaming,
  exportVideo
})
</script>

<style scoped>
.cesium-map {
  width: 100%;
  height: 100%;
  background: #000;
}

.cesium-map :deep(.cesium-widget) {
  width: 100%;
  height: 100%;
}
</style>
