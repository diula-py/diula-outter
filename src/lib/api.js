// API base 設定：跟 diula-web 一樣依 hostname 判斷，本機/線上同一份程式碼都能跑。
//   dev（localhost）→ 回傳相對路徑，走 Vite dev proxy。
//   prod（部署後）  → 回傳各後端的絕對網址（Render 服務）。
import { HttpError } from './errors'
import { getAuthHeaders } from './authToken'

const isLocal = ['localhost', '127.0.0.1', ''].includes(window.location.hostname)

const FLASK = isLocal ? '' : 'https://diula.onrender.com'
const SPRING = isLocal ? '' : 'https://diula-api.onrender.com'
const AI = isLocal ? '/ext-ai' : 'https://diula-backend-api.onrender.com/api'

// 智慧比對 / 協尋發文 / 訂閱推播（Flask :5001）
export const flask = (path) => `${FLASK}${path}`
// 證件登錄 / Threads 貼文 / 圖片（Spring Boot :8080）
export const spring = (path) => `${SPRING}${path}`
// AI 圖片辨識（Render）
export const aiApi = (path) => `${AI}${path}`

// 喚醒 Render AI 服務：免費方案閒置會休眠，冷啟動 ~60 秒。
// 在填表頁一進來就先戳一下，等使用者按送出時多半已醒。fire-and-forget、回 404 也無所謂。
// 5 分鐘內戳過就不再戳（服務閒置約 15 分鐘才睡）。
let lastAiWake = 0
export function wakeAi() {
  if (!navigator.onLine || Date.now() - lastAiWake < 5 * 60 * 1000) return
  lastAiWake = Date.now()
  fetch(aiApi('/'), { method: 'GET' }).catch(() => {})
}

// 喚醒 Render 的 Flask 服務（智慧比對 /match、協尋發文、訂閱推播都在它上面）。
// 冷啟動實測約 30 秒，沒先叫醒的話第一次比對會卡在「比對中…」、刪除物品時按鈕也會灰著不動。
// 跟 wakeAi 一樣在協尋填表頁、遺失物詳情頁一進來就戳；no-cors 只為了叫醒，不讀回應。
let lastFlaskWake = 0
export function wakeFlask() {
  if (!navigator.onLine || Date.now() - lastFlaskWake < 5 * 60 * 1000) return
  lastFlaskWake = Date.now()
  fetch(flask('/'), { method: 'GET', mode: 'no-cors', cache: 'no-store' }).catch(() => {})
}

// 喚醒 Render 的 Spring 服務（diula-api）：LINE 登入要跟它換 Firebase custom token。
// 免費方案閒置 15 分鐘休眠，Docker 的 Spring Boot 冷啟動可能超過 60 秒——比 Safari 的
// fetch 預設逾時還久，於是「叫醒它的那一次請求」自己先被瀏覽器砍掉（登入因此失敗）。
// 所以在登入頁一進來就先戳，讓開機跟使用者按登入、跳去 LINE 再跳回來的時間重疊。
// fire-and-forget、回什麼都無所謂，只要讓它開始開機。
let lastSpringWake = 0
export function wakeSpring() {
  if (!navigator.onLine || Date.now() - lastSpringWake < 5 * 60 * 1000) return
  lastSpringWake = Date.now()
  fetch(spring('/index.html'), { method: 'GET', cache: 'no-store' }).catch(() => {})
}

// 自動重試「伺服器還在開機」的請求。
//
// 三個後端都在 Render 免費方案上，閒置 15 分鐘就休眠。下一個使用者按下去時服務正在開機，
// Render 的代理層會直接回 502/503/504——那不是我們的程式回的，請求根本還沒進到程式裡。
// 使用者看到的是「伺服器忙碌中」，但其實再等幾秒就好了，所以這裡自己等一下再送一次。
//
// ⚠ 只重試 502/503/504，絕不重試 500：
//   502/503/504 代表請求沒被處理過，重送一定安全；
//   500 是程式自己炸了，可能已經寫了一半資料，重送會變成重複發文／重複訂閱。
const WAKE_STATUSES = [502, 503, 504]
const WAKE_RETRY_DELAYS = [2000, 5000, 10000]   // 累計 17 秒，再加上每次請求本身的等待

// 可中斷的等待：呼叫端有給 AbortSignal（例如 AI 辨識的 90 秒逾時）時，
// 逾時要能把「正在等重試」的這段也一起取消，不然逾時形同虛設。
function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'))
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }, { once: true })
  })
}

// 用法同 fetch（回傳的也是 Response），差別只在遇到「開機中」會自己重試。
// body 必須是可重送的（字串或 FormData）——我們的請求都是 JSON 字串，沒問題。
export async function apiFetch(url, init = {}) {
  let res = await fetch(url, init)
  for (const delay of WAKE_RETRY_DELAYS) {
    if (!WAKE_STATUSES.includes(res.status)) return res
    await sleep(delay, init.signal)
    res = await fetch(url, init)
  }
  return res
}

// AI 圖片辨識：改走我們自己 Flask 的代理（/ai/analyze-item），不再直打
// diula-backend-api。那支服務是組員維護的、沒有登入驗證也沒有輸入長度上限
// （實測送超長文字會把全站共用的 Gemini 免費額度燒到打不了），代理層補上
// 登入要求、按人限流、text／圖片大小上限，通過才轉發。見 flask_app.py。
// 逾時就放棄，避免 Render 或 Gemini 卡住時畫面停在進度條。
// 90 秒 = 冷啟動 ~60 秒 + Gemini 辨識的餘裕（代理那層會在 85 秒先逾時，
// 讓使用者看到「AI 回應逾時」而不是連線被硬斷的網路錯誤）。
const AI_TIMEOUT_MS = 90 * 1000
export async function analyzeItem({ text, base64Image }) {
  const authHeaders = await getAuthHeaders()
  if (!authHeaders) throw new Error('登入狀態已失效，請重新登入')
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), AI_TIMEOUT_MS)
  try {
    const res = await apiFetch(flask('/ai/analyze-item'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ text, base64Image }),
      signal: ctrl.signal,
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) throw new HttpError(res.status, json.error)
    return json
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('AI 回應逾時，請再試一次')
    throw e
  } finally {
    clearTimeout(timer)
  }
}

// ── 要登入的 Flask 端點共用的小工具 ───────────────────────────────────
// 每支都是「帶 token → apiFetch（會自動重試冷啟動）→ 非 2xx 丟 HttpError」，
// 各頁各寫一次只會寫出不一致的錯誤處理。
export async function flaskJson(path, { method = 'GET', body } = {}) {
  const authHeaders = await getAuthHeaders()
  if (!authHeaders) throw new Error('登入狀態已失效，請重新登入')
  const init = { method, headers: { ...authHeaders } }
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  const res = await apiFetch(flask(path), init)
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new HttpError(res.status, json.error)
    err.payload = json          // 審核退件的 reason／risks 要原樣給頁面用
    throw err
  }
  return json
}

// 協尋發文：送欄位，**不送組好的文字**——發出去的字由後端自己套模版
// （見 diula-outter 的 _build_sos_text）。回 {status:'posted'|'pending', ...}。
// 審核沒過時後端回 422，payload 帶 reason／risks。
export const submitSosPost = (body) => flaskJson('/threads/submit', { method: 'POST', body })

// 查自己那筆協尋文審到哪了（審核通過是在小後台按的，前端要自己回來問）。
// 一般用 lostId；送出當下還沒有「我的遺失物」那筆時後端發的是隨機 review_id，用那個查。
export const fetchSosStatus = ({ lostId, reviewId }) =>
  flaskJson(reviewId
    ? `/threads/sos/status?review_id=${encodeURIComponent(reviewId)}`
    : `/threads/sos/status?lost_id=${encodeURIComponent(lostId)}`)

// 小後台（/admin）。非管理者後端一律回 404，前端不另外藏。
export const adminSosQueue = (status = 'pending') =>
  flaskJson(`/admin/sos/queue?status=${encodeURIComponent(status)}`)
export const adminSosApprove = (id) =>
  flaskJson(`/admin/sos/${encodeURIComponent(id)}/approve`, { method: 'POST' })
export const adminSosReject = (id, reason) =>
  flaskJson(`/admin/sos/${encodeURIComponent(id)}/reject`, { method: 'POST', body: { reason } })
export const adminSosTakedown = (id) =>
  flaskJson(`/admin/sos/${encodeURIComponent(id)}/takedown`, { method: 'POST' })

// Spring 版的 flaskJson：帶登入憑證打 Spring Boot（diula-api），非 2xx 丟 HttpError。
// 目前只有管理者抽查證件照這條路用得到，所以放在要用的地方旁邊，不提前搬去共用。
async function springJson(path, { method = 'GET', body } = {}) {
  const authHeaders = await getAuthHeaders()
  if (!authHeaders) throw new Error('登入狀態已失效，請重新登入')
  const init = { method, headers: { ...authHeaders } }
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  const res = await apiFetch(spring(path), init)
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new HttpError(res.status, json.error)
  return json
}

// 小後台：抽查所有人上傳的打碼證件照（見 diula-api 的 IdCardController 2026-12 加的
// /admin/id-cards）。非管理者一樣回 404。只回 metadata，圖片另外用
// adminIdCardImageBlobUrl 抓——Spring 那支圖片端點要登入憑證，<img src> 掛不上
// Authorization header，所以得自己 fetch 成 blob 再轉成本機的 object URL。
export const adminIdCardsQueue = () => springJson('/api/admin/id-cards')

// 刪除：只刪 diula_id_card 那筆審核用副本，不會動使用者「我的拾獲物」裡的正式資料
// （見 diula-api 那支的註解）。頁面上會跟管理者講清楚這個邊界。
export const adminDeleteIdCard = (id) =>
  springJson(`/api/admin/id-cards/${encodeURIComponent(id)}`, { method: 'DELETE' })

export async function adminIdCardImageBlobUrl(id) {
  const authHeaders = await getAuthHeaders()
  if (!authHeaders) throw new Error('登入狀態已失效，請重新登入')
  const res = await apiFetch(spring(`/api/admin/id-cards/${encodeURIComponent(id)}/image`), {
    headers: authHeaders,
  })
  if (!res.ok) throw new HttpError(res.status)
  const blob = await res.blob()
  return URL.createObjectURL(blob)
}

// Threads 貼文：優先讀每日靜態快照（diula-web GitHub Pages，永遠醒著、CDN、秒開），
// 讀不到才退回會睡的 Spring Boot /api/posts（Render 冷啟動要 ~50 秒）。
// 資料一天才更新一次（scraper 每天跑），快照由每日同步的 export_threads_snapshot.py 產生並推上 Pages。
export const THREADS_SNAPSHOT = 'https://saamiin.github.io/diula-web/threads_posts.json'

// 離線備援：最後一次成功抓到的快照另存一份在 localStorage（約 40KB）。
// SW 的 threads-snapshot 快取是第一層；iOS 清掉 SW 快取、或 SW 還沒接手時，靠這份。
const THREADS_LOCAL_KEY = 'diula_threads_snapshot'

function saveLocalThreads(data) {
  try {
    localStorage.setItem(THREADS_LOCAL_KEY, JSON.stringify(data))
  } catch {
    /* storage 滿了或不能用就算了 */
  }
}

function loadLocalThreads() {
  try {
    const data = JSON.parse(localStorage.getItem(THREADS_LOCAL_KEY) || 'null')
    return Array.isArray(data) ? data : null
  } catch {
    return null
  }
}

async function fetchSnapshot() {
  const r = await fetch(THREADS_SNAPSHOT, { cache: 'no-cache' })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const data = await r.json()
  if (!Array.isArray(data)) throw new Error('快照格式錯誤')
  saveLocalThreads(data)
  return data
}

// 開網站時在背景先抓一次快照（main.jsx 呼叫），沒點進 Threads 頁離線也看得到。
export function prefetchThreadsSnapshot() {
  if (!navigator.onLine) return
  fetchSnapshot().catch(() => {})
}

// 上次讀到的 Threads 貼文（記憶體）。從貼文詳情返回列表時先拿這份畫出完整列表，
// 瀏覽器才捲得回原本的位置（不然先顯示「載入中」、頁面太短，iOS 會留一大塊白色沒畫）。
let threadsCache = null
export function getCachedThreadsPosts() {
  return threadsCache
}

export async function fetchThreadsPosts() {
  const posts = await fetchThreadsPostsUncached()
  if (Array.isArray(posts)) threadsCache = posts
  return posts
}

async function fetchThreadsPostsUncached() {
  try {
    // 離線時這個 fetch 會由 SW 回傳快取的快照
    return await fetchSnapshot()
  } catch {
    /* 快照暫時讀不到 → 退回後端 API（離線就不打了） */
  }
  if (navigator.onLine) {
    try {
      const r = await fetch(spring('/api/posts'))
      if (r.ok) return await r.json()
    } catch {
      /* 後端也讀不到 → 用本機備份 */
    }
  }
  const local = loadLocalThreads()
  if (local) return local
  const err = new Error('讀不到 Threads 貼文')
  err.offline = !navigator.onLine
  throw err
}
