// PWA Service Worker 註冊與更新（設定在 vite.config.js）。
// registerType 是 'prompt'：新版 SW 下載好後會先「等待」，舊版繼續服務目前的頁面，
// 等我們呼叫 updateSW() 才換上新版並重新整理。這樣可以避開正在填表單的頁面——
// 登記、跨平台搜尋填到一半被自動重整，照片和描述就全沒了。
import { registerSW } from 'virtual:pwa-register'

// 這些頁面有使用者輸入、或靠 location.state 帶資料，重整會弄丟 → 有新版也先不換。
// Threads 貼文頁只是瀏覽，可以照常更新。
function isBusyRoute(pathname) {
  if (pathname.startsWith('/search/threads')) return false
  return ['/register', '/search', '/login'].some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

// 使用者在這一頁有沒有填過東西（打字、選照片、勾選…）。換頁時歸零。
// 2026-11-30：原本只要停在表單頁就永遠不換新版——直接打開表單頁、一路重新整理，看到的都是舊版。
// 改成：表單頁「還沒填任何東西、也不是從上一步帶資料進來」時照樣換新版，這時重整什麼都不會弄丟。
let touched = false
if (typeof document !== 'undefined') {
  const markTouched = () => {
    touched = true
  }
  document.addEventListener('input', markTouched, true)
  document.addEventListener('change', markTouched, true)
}

// react-router 把 navigate(..., { state }) 存在 history.state.usr；有值代表是上一步帶資料進來的
// （例如確認標籤頁收到照片），裡面可能有 blob 網址，重整後就失效了，所以不能換。
function hasCarriedState() {
  const usr = window.history.state?.usr
  return usr != null && !(typeof usr === 'object' && Object.keys(usr).length === 0)
}

function isBusy() {
  return isBusyRoute(currentRoute()) && (touched || hasCarriedState())
}

// HashRouter：路由在 # 後面（react-router 換頁會同步改 hash），隨時都能從網址讀到目前頁面。
function currentRoute() {
  return window.location.hash.replace(/^#/, '').split('?')[0] || '/'
}

let updateSW = null
let updatePending = false

// 有等待中的新版、而且目前不會弄丟使用者資料 → 換上新版（會重新整理一次）。
// 由 SwUpdater 在每次換頁時呼叫；新版剛下載好時也會呼叫一次。
export function applyPendingUpdate({ routeChanged = false } = {}) {
  if (routeChanged) touched = false
  if (!updatePending || !updateSW || isBusy()) return
  updatePending = false
  // registerSW 只在「這頁載入時就已經有 SW」才會自己重整；第一次安裝後同一頁又遇到更新時不會，這裡補上。
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
  updateSW(true)
}

export function initPwa() {
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      updatePending = true
      applyPendingUpdate()
    },
    // 展場裝置可能整天開著不重整 → 每小時、以及每次切回這個分頁時都主動檢查一次更新。
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return
      const checkUpdate = () => {
        if (navigator.onLine) registration.update().catch(() => {})
      }
      setInterval(checkUpdate, 60 * 60 * 1000)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return
        checkUpdate()
        applyPendingUpdate() // 已經下載好在等的新版，切回來時如果沒在填東西就直接換
      })
    },
  })
}
