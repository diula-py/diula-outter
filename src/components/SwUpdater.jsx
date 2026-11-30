import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { applyPendingUpdate } from '../lib/pwa'

// 每次換頁檢查一次：如果有等待中的新版，而且換上不會弄丟使用者填的資料，就換上新版。見 lib/pwa.js。
export default function SwUpdater() {
  const { pathname } = useLocation()
  useEffect(() => {
    applyPendingUpdate({ routeChanged: true })
  }, [pathname])
  return null
}
