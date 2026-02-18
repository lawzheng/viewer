<template>
  <div class="app-container">
    <!-- 顶部导航栏 -->
    <div class="header">
      <div class="title">3D路径漫游系统</div>
      <div class="header-actions">
        <el-button type="primary" @click="handleExportVideo" :disabled="!pathStore.pathPoints.length">
          <el-icon><VideoCamera /></el-icon>
          导出视频
        </el-button>
      </div>
    </div>

    <!-- 主体内容 -->
    <div class="main-content">
      <!-- 左侧边栏 -->
      <div class="sidebar">
        <div class="sidebar-section">
          <h3>📁 模型管理</h3>
          <el-button type="primary" size="small" @click="handleLoadModel">
            <el-icon><FolderUpload /></el-icon>
            加载模型
          </el-button>
          <div v-if="modelStore.currentModel" class="model-info">
            <p><strong>当前模型：</strong>{{ modelStore.currentModel.name }}</p>
            <p><strong>文件：</strong>{{ getFileName(modelStore.currentModel.path) }}</p>
          </div>
        </div>

        <el-divider />

        <div class="sidebar-section">
          <h3>📍 路径管理</h3>
          <el-button-group>
            <el-button size="small" @click="handleAddPoint">
              <el-icon><Plus /></el-icon>
              添加路径点
            </el-button>
            <el-button size="small" @click="handleClearPath">
              <el-icon><Delete /></el-icon>
              清空路径
            </el-button>
          </el-button-group>
          
          <div class="path-points">
            <h4>路径点列表 ({{ pathStore.pathPoints.length }})</h4>
            <ul v-if="pathStore.pathPoints.length">
              <li v-for="(point, index) in pathStore.pathPoints" :key="index">
                <span>点 {{ index + 1 }}:</span>
                <span class="coord">
                  {{ point.longitude.toFixed(6) }}, {{ point.latitude.toFixed(6) }}
                </span>
                <el-button type="danger" size="small" circle @click="handleRemovePoint(index)">
                  <el-icon><Close /></el-icon>
                </el-button>
              </li>
            </ul>
            <p v-else class="empty-state">暂无路径点</p>
          </div>
        </div>

        <el-divider />

        <div class="sidebar-section">
          <h3>🎬 漫游控制</h3>
          <el-space direction="vertical" :size="10" style="width: 100%">
            <el-select v-model="exportSettings.resolution" placeholder="选择分辨率">
              <el-option label="480p (854×480)" value="480p" />
              <el-option label="720p (1280×720)" value="720p" />
              <el-option label="1080p (1920×1080)" value="1080p" />
              <el-option label="2K (2560×1440)" value="2k" />
              <el-option label="4K (3840×2160)" value="4k" />
            </el-select>

            <el-select v-model="exportSettings.fps" placeholder="选择帧率">
              <el-option label="24 fps" :value="24" />
              <el-option label="30 fps" :value="30" />
              <el-option label="60 fps" :value="60" />
            </el-select>

            <el-slider v-model="exportSettings.speed" :min="1" :max="10" :step="0.5" show-input />
            <div style="font-size: 12px; color: #666">漫游速度</div>

            <el-button type="primary" @click="handleStartRoaming" :disabled="pathStore.pathPoints.length < 2">
              <el-icon><VideoPlay /></el-icon>
              开始漫游
            </el-button>
          </el-space>
        </div>
      </div>

      <!-- 3D 视图 -->
      <div class="viewer-container">
        <DvgisMap @camera-changed="handleCameraChanged" ref="mapRef" />
      </div>
    </div>

    <!-- 视频导出进度对话框 -->
    <el-dialog v-model="exportDialogVisible" title="正在导出视频" width="400px" :close-on-click-modal="false">
      <div class="export-progress">
        <el-progress :percentage="exportProgress" :status="exportStatus" />
        <p class="progress-text">{{ exportStatusText }}</p>
      </div>
      <template #footer v-if="exportProgress === 100">
        <el-button @click="exportDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { VideoCamera, FolderUpload, Plus, Delete, Close, VideoPlay } from '@element-plus/icons-vue'
import DvgisMap from './components/DvgisMap.vue'
import { useModelStore } from './stores/modelStore'
import { usePathStore } from './stores/pathStore'

const modelStore = useModelStore()
const pathStore = usePathStore()
const mapRef = ref()

// 视频导出设置
const exportSettings = reactive({
  resolution: '1080p',
  fps: 30,
  speed: 2
})

// 导出对话框状态
const exportDialogVisible = ref(false)
const exportProgress = ref(0)
const exportStatus = ref<'success' | 'exception' | undefined>(undefined)
const exportStatusText = ref('准备中...')

// 加载模型
const handleLoadModel = async () => {
  if (!window.electronAPI) {
    ElMessage.warning('Electron API 不可用，请在桌面应用中使用')
    return
  }

  try {
    const filePaths = await window.electronAPI.openFileDialog()
    if (filePaths && filePaths.length > 0) {
      const filePath = filePaths[0]
      const fileName = filePath.split(/[/\\]/).pop() || 'Unknown'
      modelStore.setCurrentModel({
        name: fileName.replace(/\.[^/.]+$/, ''),
        path: filePath,
        type: 'glb'
      })
      ElMessage.success(`已加载模型: ${fileName}`)
      
      // 通知地图组件加载模型
      if (mapRef.value && mapRef.value.loadModel) {
        mapRef.value.loadModel(filePath)
      }
    }
  } catch (error) {
    ElMessage.error('加载模型失败')
    console.error(error)
  }
}

// 添加路径点
const handleAddPoint = () => {
  if (mapRef.value && mapRef.value.getCurrentCameraPosition) {
    const position = mapRef.value.getCurrentCameraPosition()
    if (position) {
      pathStore.addPoint({
        longitude: position.longitude,
        latitude: position.latitude,
        height: position.height,
        heading: position.heading,
        pitch: position.pitch,
        roll: position.roll,
        duration: 2000 // 默认停留2秒
      })
      ElMessage.success(`已添加路径点 ${pathStore.pathPoints.length}`)
    }
  } else {
    ElMessage.warning('无法获取相机位置')
  }
}

// 移除路径点
const handleRemovePoint = (index: number) => {
  pathStore.removePoint(index)
  ElMessage.success('已移除路径点')
}

// 清空路径
const handleClearPath = () => {
  pathStore.clearPath()
  ElMessage.success('已清空所有路径点')
}

// 相机位置变化
const handleCameraChanged = (position: any) => {
  // 可以在这里实时更新相机位置显示
}

// 开始漫游
const handleStartRoaming = () => {
  if (mapRef.value && mapRef.value.startRoaming) {
    mapRef.value.startRoaming(pathStore.pathPoints, exportSettings.speed)
    ElMessage.success('开始路径漫游')
  }
}

// 导出视频
const handleExportVideo = async () => {
  if (!window.electronAPI) {
    ElMessage.warning('Electron API 不可用，请在桌面应用中使用')
    return
  }

  try {
    const defaultFileName = `path-roam-${Date.now()}.mp4`
    const filePath = await window.electronAPI.saveFileDialog(defaultFileName)
    
    if (filePath) {
      exportDialogVisible.value = true
      exportProgress.value = 0
      exportStatus.value = undefined
      exportStatusText.value = '准备录制...'

      if (mapRef.value && mapRef.value.exportVideo) {
        await mapRef.value.exportVideo(filePath, {
          resolution: exportSettings.resolution,
          fps: exportSettings.fps,
          onProgress: (progress: number) => {
            exportProgress.value = Math.round(progress)
            if (progress < 30) exportStatusText.value = '正在录制...'
            else if (progress < 70) exportStatusText.value = '正在编码...'
            else exportStatusText.value = '正在导出...'
          },
          onComplete: () => {
            exportProgress.value = 100
            exportStatus.value = 'success'
            exportStatusText.value = '导出完成！'
            ElMessage.success('视频导出成功')
          },
          onError: (error: any) => {
            exportStatus.value = 'exception'
            exportStatusText.value = '导出失败'
            ElMessage.error('视频导出失败')
            console.error(error)
          }
        })
      }
    }
  } catch (error) {
    ElMessage.error('导出失败')
    console.error(error)
    exportDialogVisible.value = false
  }
}

// 获取文件名
const getFileName = (path: string) => {
  return path.split(/[/\\]/).pop() || 'Unknown'
}
</script>

<style scoped>
.app-container {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.header {
  height: 60px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  color: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.title {
  font-size: 24px;
  font-weight: bold;
}

.main-content {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.sidebar {
  width: 300px;
  background: #f5f5f5;
  padding: 20px;
  overflow-y: auto;
  border-right: 1px solid #e0e0e0;
}

.sidebar-section {
  margin-bottom: 20px;
}

.sidebar-section h3 {
  margin: 0 0 15px 0;
  font-size: 16px;
  color: #333;
}

.sidebar-section h4 {
  margin: 10px 0;
  font-size: 14px;
  color: #666;
}

.model-info {
  margin-top: 10px;
  padding: 10px;
  background: white;
  border-radius: 4px;
  font-size: 12px;
}

.model-info p {
  margin: 5px 0;
  word-break: break-all;
}

.path-points ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.path-points li {
  display: flex;
  align-items: center;
  padding: 8px;
  margin-bottom: 5px;
  background: white;
  border-radius: 4px;
  font-size: 12px;
}

.path-points li .coord {
  flex: 1;
  margin: 0 10px;
  color: #666;
}

.empty-state {
  text-align: center;
  color: #999;
  font-size: 12px;
  padding: 20px 0;
}

.viewer-container {
  flex: 1;
  position: relative;
}

.export-progress {
  text-align: center;
}

.progress-text {
  margin-top: 15px;
  color: #666;
  font-size: 14px;
}
</style>
