export default {
  plugins: [
    {
      name: 'electron-vite-vue',
      config() {
        return {
          optimizeDeps: {
            include: ['cesium']
          }
        }
      }
    }
  ]
}
