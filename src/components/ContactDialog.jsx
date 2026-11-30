import { useState } from 'react'
import { WireDialog, DialogTitle, DialogButton } from './DialogKit'

// 聯絡信箱：跟服務條款／隱私權政策「聯絡方式」條文、桌機頁尾「聯絡我們」同一個
export const SUPPORT_EMAIL = 'diula.112ics@gmail.com'

// 複製文字：先用 Clipboard API，不支援（舊瀏覽器、非 https）時退回 execCommand
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.cssText = 'position:fixed;opacity:0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    } catch {
      return false
    }
  }
}

// 「遇到問題嗎？」聯絡彈窗：登入頁的「遇到問題嗎？」和手機個人頁的「聯絡我們」共用。
// 不直接 mailto：iPhone 預設郵件設成 Gmail 時，從 PWA 叫起 Gmail 會閃退。
// 先跳這個彈窗，可以複製信箱自己貼，或照舊用郵件 App 寄信（主旨留白）。
export default function ContactDialog({ onClose }) {
  const [copied, setCopied] = useState(false)

  async function copyEmail() {
    if (await copyText(SUPPORT_EMAIL)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <WireDialog height={251} onClose={onClose} label="遇到問題嗎">
      <DialogTitle top={62} width={246}>遇到問題嗎？</DialogTitle>
      <div className="absolute left-1/2 top-[94px] w-[246px] -translate-x-1/2 text-center text-xs font-normal leading-3 opacity-70">
        請寄信給我們，會盡快回覆
      </div>
      <div className="absolute left-1/2 top-[116px] w-[246px] -translate-x-1/2 select-all text-center text-sm font-medium leading-4 text-brown">
        {SUPPORT_EMAIL}
      </div>
      <DialogButton left={30} top={156} width={115} onClick={copyEmail}>{copied ? '已複製' : '複製信箱'}</DialogButton>
      <DialogButton left={155} top={156} width={115} tone="blue" onClick={() => { window.location.href = `mailto:${SUPPORT_EMAIL}` }}>寄信</DialogButton>
    </WireDialog>
  )
}
