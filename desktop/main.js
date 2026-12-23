import { app, BrowserWindow, Menu, protocol, shell } from 'electron'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const TITLE = 'Parti Büyüklüğü'
const ORIGIN = 'app://parti'
const root = path.join(import.meta.dirname, app.isPackaged ? 'dist' : '../dist')
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }

// A fixed origin instead of file://, so module workers, localStorage and IndexedDB behave as in the browser.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }])

async function serve(request) {
  try {
    const { pathname } = new URL(request.url)
    const file = path.join(root, pathname === '/' ? 'index.html' : decodeURIComponent(pathname))
    if (!file.startsWith(root + path.sep)) return new Response(null, { status: 403 })
    return new Response(await readFile(file), { headers: { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' } })
  } catch { return new Response(null, { status: 404 }) }
}

let window = null
function createWindow() {
  window = new BrowserWindow({ width: 1320, height: 880, minWidth: 720, minHeight: 560, title: TITLE, show: false, backgroundColor: '#f4f5f9', webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } })
  window.once('ready-to-show', () => window.show())
  window.on('closed', () => { window = null })
  window.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' } })
  window.webContents.on('will-navigate', (event, url) => { if (!url.startsWith(`${ORIGIN}/`)) event.preventDefault() })
  window.loadURL(`${ORIGIN}/`)
}

function buildMenu() {
  const mac = process.platform === 'darwin'
  const print = { label: 'Yazdır / PDF…', accelerator: 'CmdOrCtrl+P', click: () => window?.webContents.executeJavaScript('window.print()') }
  return Menu.buildFromTemplate([
    ...(mac ? [{ label: TITLE, submenu: [{ role: 'about', label: `${TITLE} Hakkında` }, { type: 'separator' }, { role: 'hide', label: 'Gizle' }, { role: 'hideOthers', label: 'Diğerlerini Gizle' }, { role: 'unhide', label: 'Tümünü Göster' }, { type: 'separator' }, { role: 'quit', label: 'Çık' }] }] : []),
    { label: 'Dosya', submenu: [print, { type: 'separator' }, mac ? { role: 'close', label: 'Pencereyi Kapat' } : { role: 'quit', label: 'Çıkış' }] },
    { label: 'Düzen', submenu: [{ role: 'undo', label: 'Geri Al' }, { role: 'redo', label: 'Yinele' }, { type: 'separator' }, { role: 'cut', label: 'Kes' }, { role: 'copy', label: 'Kopyala' }, { role: 'paste', label: 'Yapıştır' }, { role: 'selectAll', label: 'Tümünü Seç' }] },
    { label: 'Görünüm', submenu: [{ role: 'reload', label: 'Yenile' }, { type: 'separator' }, { role: 'resetZoom', label: 'Gerçek Boyut' }, { role: 'zoomIn', label: 'Yakınlaştır' }, { role: 'zoomOut', label: 'Uzaklaştır' }, { type: 'separator' }, { role: 'togglefullscreen', label: 'Tam Ekran' }] },
  ])
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if (window) { if (window.isMinimized()) window.restore(); window.focus() } })
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
  app.whenReady().then(() => {
    protocol.handle('app', serve)
    Menu.setApplicationMenu(buildMenu())
    createWindow()
    app.on('activate', () => { if (!window) createWindow() })
  })
}
