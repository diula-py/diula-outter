import { useState } from 'react'
import { Link } from 'react-router-dom'
import { asset } from '../lib/asset'
import ContactDialog from './ContactDialog'

// 桌機版（lg:）頁尾，照 Figma 桌機設計稿。只在登入／尋找／拾獲／個人頁出現
// （跟 DesktopTopNav 一樣，手機版完全看不到）。
export default function DesktopFooter() {
  const [contactOpen, setContactOpen] = useState(false)

  return (
    <>
      <footer className="mt-16 hidden w-full border-t border-card bg-[#F3F0E1] lg:flex lg:justify-center">
        <div className="flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-6 px-8 py-12">
          <img src={asset('/icons/diula-logo-cropped.png')} alt="DiuLa!" className="h-5 opacity-80" />
          <nav className="flex flex-wrap gap-6">
            <Link to="/faq" className="text-sm font-medium text-brown opacity-80">FAQ</Link>
            <Link to="/privacy" className="text-sm font-medium text-brown opacity-80">隱私權政策</Link>
            <Link to="/terms" className="text-sm font-medium text-brown opacity-80">服務條款</Link>
            <a href="https://about.diula.co" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-brown opacity-80">關於DiuLa!</a>
            {/* 聯絡我們：跟條款／隱私權政策裡「聯絡方式」條文同一個信箱，不是另開一個管道。
                2026-11-30：原本直接 mailto，電腦沒設預設郵件 App 時點了沒反應；改成跳跟手機版
                一樣的 ContactDialog（顯示信箱、可複製或用郵件 App 寄信，收件人已填好） */}
            <button type="button" onClick={() => setContactOpen(true)} className="text-sm font-medium text-brown opacity-80">聯絡我們</button>
          </nav>
          <span className="text-sm font-medium text-brown">© 2026 DiuLa! 一站式遺失物AI協尋平台. All rights reserved.</span>
        </div>
      </footer>
      {contactOpen && <ContactDialog onClose={() => setContactOpen(false)} />}
    </>
  )
}
