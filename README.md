# 3D路径漫游系统

基于 **Electron + Vue3 + Cesium** 的桌面应用，支持3D模型浏览、路径规划和视频导出。

## 技术栈

- **桌面框架**: Electron 28
- **前端框架**: Vue 3 + TypeScript
- **3D引擎**: Cesium 1.115.0
- **UI组件**: Element Plus
- **状态管理**: Pinia
- **动画**: @tweenjs/tween.js
- **构建工具**: Vite + electron-vite

## 快速开始

### 1. 安装依赖

```bash
cd 3d-path-roamer
npm install
```

### 2. 开发模式

```bash
# 启动开发服务器（Web版）
npm run dev

# 启动Electron应用
npm run electron:dev
```

### 3. 打包

```bash
npm run electron:build
```

## 功能特性

### 核心功能

- **模型加载**: 支持加载 .glb, .gltf, .obj, .fbx 格式的3D模型
- **路径管理**: 添加、删除、编辑路径点
- **相机漫游**: 沿路径平滑移动相机
- **视频导出**: 支持480p到4K各档位导出

### 分辨率支持

- 480p (854×480)
- 720p (1280×720)
- 1080p (1920×1080)
- 2K (2560×1440)
- 4K (3840×2160)

### 帧率支持

- 24 fps
- 30 fps
- 60 fps

## 项目结构

```
3d-path-roamer/
├── electron/              # Electron主进程和预加载脚本
│   ├── main.ts           # 主进程入口
│   └── preload.ts        # 预加载脚本
├── src/
│   ├── components/       # Vue组件
│   │   └── DvgisMap.vue  # 3D地图组件
│   ├── stores/           # Pinia状态管理
│   │   ├── modelStore.ts # 模型状态
│   │   └── pathStore.ts  # 路径状态
│   ├── App.vue           # 主应用组件
│   └── main.ts           # Vue应用入口
├── public/               # 静态资源
├── dist/                 # 渲染进程打包输出
├── dist-electron/        # Electron进程打包输出
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## 使用说明

### 1. 加载模型

1. 点击「加载模型」按钮
2. 选择要加载的3D模型文件
3. 模型会显示在地图上

### 2. 创建路径

1. 在地图上导航到要添加路径点的位置
2. 点击「添加路径点」按钮
3. 重复上述步骤添加更多路径点

### 3. 开始漫游

1. 确保至少有2个路径点
2. 调整漫游速度
3. 点击「开始漫游」按钮

### 4. 导出视频

1. 设置分辨率和帧率
2. 点击「导出视频」按钮
3. 选择保存位置
4. 等待导出完成

## 开发说明

### 主进程通信

应用通过IPC（进程间通信）在Electron主进程和渲染进程之间传递数据：

```typescript
// 渲染进程调用
const filePath = await window.electronAPI.saveFileDialog('video.mp4')

// 主进程处理
ipcMain.handle('save-file-dialog', async (event, defaultPath) => {
  const result = await dialog.showSaveDialog({ defaultPath })
  return result.filePath
})
```

### 状态管理

使用Pinia管理应用状态：

```typescript
// 模型状态
const modelStore = useModelStore()
modelStore.setCurrentModel({ name, path, type })

// 路径状态
const pathStore = usePathStore()
pathStore.addPoint({ longitude, latitude, height, ... })
```

## 许可证

MIT License
