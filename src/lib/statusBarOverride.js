// 讓頁面自己指定狀態列色帶的顏色（StatusBarColor 預設是依網址決定）。
// 用在「同一個網址、畫面會換」的頁面：例如 /search/subscribe 填表時有米色 header，
// 訂閱成功後換成沒有 header 的白底成功頁，色帶要跟著變白。
import { useEffect, useSyncExternalStore } from 'react'

let override = null
const listeners = new Set()

function set(color) {
  override = color
  listeners.forEach((l) => l())
}

export function useStatusBarOverrideValue() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l) },
    () => override,
  )
}

// color 為 null／undefined 時不覆蓋；離開頁面（unmount）自動清掉
export function useStatusBarColor(color) {
  useEffect(() => {
    if (!color) return
    set(color)
    return () => set(null)
  }, [color])
}

// 聚光燈教學、彈窗開著時，狀態列也要跟著變暗。iOS 的狀態列底色畫在網頁之外（Safari 的 theme-color），
// 主畫面 App 的頂端色帶也不在遮罩範圍內，所以由 StatusBarColor 直接把同一層暗色疊上去。
// 可以疊好幾層（例如彈窗上再開一個彈窗），依開啟順序一層層疊。
let dims = []
const dimListeners = new Set()
const notifyDim = () => dimListeners.forEach((l) => l())

export function useStatusBarDimValue() {
  return useSyncExternalStore(
    (l) => { dimListeners.add(l); return () => dimListeners.delete(l) },
    () => dims,
  )
}

// layer：[r, g, b, a] 遮罩顏色；null 表示不疊
export function useStatusBarDim(layer) {
  const key = layer?.join(',')
  useEffect(() => {
    if (!key) return
    const entry = key.split(',').map(Number)
    dims = [...dims, entry]
    notifyDim()
    return () => { dims = dims.filter((d) => d !== entry); notifyDim() }
  }, [key])
}

// 把 rgba 遮罩疊在不透明的 #rrggbb 上，算出疊完的顏色（theme-color 不吃半透明）
export function blendOver(hex, [r, g, b, a]) {
  const n = parseInt(hex.slice(1), 16)
  const mix = (c, o) => Math.round(c * (1 - a) + o * a).toString(16).padStart(2, '0')
  return `#${mix((n >> 16) & 255, r)}${mix((n >> 8) & 255, g)}${mix(n & 255, b)}`
}
