import { useCallback, useEffect, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { useStatusBarColor } from '../lib/statusBarOverride'
import { Backdrop } from './DialogKit'

/**
 * 「第一個使用教學」：第一次登入後跳出的全螢幕、可左右滑的卡片（2026-11 開會定案：草稿的「樣式 A」，底色用彈窗的米色）。
 * 之後另有「尋找使用教學」「拾獲使用教學」，跟這個分開。
 * 什麼時候跳出、看過紀錄怎麼存，見 OnboardingGate.jsx 與 lib/onboarding.js。
 *
 * 卡片順序 1→2→4→3（開會定案）。文案是 PM 2026-11-14 給的定稿；body 裡的 \n 會換行。
 * 放大鏡、信封、小人都是美術給的動畫 SVG（2026-11-16：第三張原本的鈴鐺佔位圖換成信封動畫循環版）
 * （CSS keyframes 寫在 SVG 裡，要用 <img> 載入才會動，見 diula_find_magnifier／diula_envelope／diula_pick_stand 的 README）。
 *
 * 按鈕比照彈窗的 DialogButton：60 高、圓角 50、1px 黑框、咖啡色字 20/500；
 * 「上一步」白底、「下一步／開始使用」藍底。
 */

// 淺藍圓底（設計稿草稿 210px，換算實際尺寸約 260）
function Blob({ children }) {
  return (
    <div className="flex h-[260px] w-[260px] items-center justify-center rounded-full bg-blue land:h-[120px] land:w-[120px]">
      {children}
    </div>
  )
}

const CARDS = [
  {
    title: '歡迎加入DiuLa!',
    // 「失物，」包成不換行，避免窄螢幕把「失物」拆成兩行（17 字寬時會斷成「找回失／物，」）
    body: (
      <>
        一站式AI遺失物協尋平台{'\n'}在這裡，你能更快、更安心地找回<span className="whitespace-nowrap">失物，</span>也能幫助失主與失物重逢！
      </>
    ),
    art: <img src={asset('/icons/diula-logo-cropped.png')} alt="" className="w-[270px] land:w-[180px]" />,
  },
  {
    title: '東西不見了？',
    body: '到「尋找遺失物」一次查詢四大平台的拾獲物；還可以精準搜尋Threads上的協尋文。',
    art: (
      <Blob>
        {/* will-change-transform：讓放大鏡自己一個圖層。iPhone Safari 上它放在左右滑動的捲動容器裡，
            動畫重畫時會被切成好幾塊分別更新，鏡框中間出現一條錯位的接縫（首頁沒有捲動容器所以正常）。 */}
        <img src={asset('/icons/illustration-search.svg')} alt="" draggable={false}
          className="h-[200px] w-[200px] select-none will-change-transform land:h-[92px] land:w-[92px]" />
      </Blob>
    ),
  },
  {
    title: '還沒找到也別急',
    body: 'DiuLa!自動連續5日比對並通知你相符物品，也可以幫你匿名代發Threads協尋文！',
    art: (
      <Blob>
        {/* 橫式圖（2110×1750），用寬度控制大小；跟放大鏡一樣放在左右滑動的捲動容器裡，加 will-change-transform 避免 iPhone 上動畫重畫出現接縫 */}
        <img src={asset('/icons/illustration-envelope.svg')} alt="" draggable={false}
          className="h-auto w-[200px] select-none will-change-transform land:w-[92px]" />
      </Blob>
    ),
  },
  {
    title: '撿到東西？',
    body: '到「登錄拾獲物」3步完成通報，證件個資可以打碼！',
    art: (
      <Blob>
        {/* 直式圖（880×1220），用高度控制大小 */}
        <img src={asset('/icons/illustration-found.svg')} alt="" draggable={false}
          className="h-[185px] w-auto select-none land:h-[85px]" />
      </Blob>
    ),
  },
]

const BUTTON_CLASS =
  'box-border flex h-[60px] flex-1 items-center justify-center rounded-[50px] border border-black text-xl font-medium text-brown ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown land:h-12 land:text-base'

export default function OnboardingTour({ onClose }) {
  const trackRef = useRef(null)
  // 按按鈕切換時要捲到的那一張；捲到之前忽略 scroll 事件，手指一碰就取消
  const targetRef = useRef(null)
  const [current, setCurrent] = useState(0)
  const last = CARDS.length - 1

  // 狀態列色帶跟著米色底
  useStatusBarColor('#f3f0e1')

  // 教學開著時後面的頁面不要跟著捲
  useEffect(() => {
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    return () => { html.style.overflow = prev }
  }, [])

  const go = useCallback((i) => {
    const track = trackRef.current
    if (!track) return
    const next = Math.max(0, Math.min(last, i))
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    targetRef.current = next
    track.scrollTo({ left: next * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' })
    setCurrent(next)
  }, [last])

  // 使用者用手指滑動時，依捲動位置更新目前是第幾張。
  // 按按鈕觸發的平滑捲動途中不更新：不然捲到一半前會先被算回上一張、過半又變下一張，按鈕跟圓點會來回跳。
  const handleScroll = () => {
    const track = trackRef.current
    if (!track) return
    const i = Math.round(track.scrollLeft / track.clientWidth)
    if (targetRef.current !== null) {
      if (Math.abs(track.scrollLeft - targetRef.current * track.clientWidth) < 2) targetRef.current = null
      return
    }
    if (i !== current) setCurrent(i)
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="DiuLa! 使用教學"
      className="fixed inset-0 z-[998] flex justify-center">
      <Backdrop className="bg-card" />
      <div className="relative flex h-full w-full max-w-[393px] flex-col pt-[env(safe-area-inset-top)] text-brown land:max-w-[700px]">
        <div className="flex shrink-0 justify-end px-5 pt-[18px] land:pt-2">
          {/* 咖啡色字＋半透明白膠囊底：iOS 27 狀態列下方有模糊效果，原本淺灰字幾乎看不到 */}
          <button type="button" onClick={onClose}
            className="rounded-full bg-white/80 px-4 py-1.5 text-base font-medium text-brown focus-visible:outline-2 focus-visible:outline-brown">
            跳過
          </button>
        </div>

        <div ref={trackRef} onScroll={handleScroll} onPointerDown={() => { targetRef.current = null }}
          onTouchStart={() => { targetRef.current = null }}
          className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {CARDS.map((card, i) => (
            <section key={card.title} aria-hidden={i !== current}
              className="flex w-full shrink-0 snap-center flex-col items-center gap-[18px] px-8 pb-4 text-center land:flex-row land:gap-8 land:text-left">
              <div className="flex min-h-0 w-full flex-1 items-center justify-center land:w-auto land:flex-none">
                {card.art}
              </div>
              <div className="flex flex-col items-center gap-[18px] land:items-start land:gap-3">
                <h2 className="text-2xl font-bold leading-[1.3]">{card.title}</h2>
                <p className="max-w-[17em] whitespace-pre-line text-base font-normal leading-normal text-[#6b5440]">{card.body}</p>
              </div>
            </section>
          ))}
        </div>

        <div className="flex shrink-0 justify-center gap-2 pb-1 pt-4 land:pt-1" aria-hidden="true">
          {CARDS.map((card, i) => (
            <span key={card.title}
              className={`h-[9px] rounded-full transition-all duration-200 motion-reduce:transition-none ${i === current ? 'w-6 bg-brown' : 'w-[9px] bg-[#d9d2c2]'}`} />
          ))}
        </div>

        {/* 「上一步」一直都在 DOM 裡，第 1 張時寬度縮成 0、透明；滑到第 2 張再平滑展開，
            「下一步」跟著從整排縮成半寬，避免按鈕瞬間出現造成跳動。間距用 margin 而不是 gap，才能一起收掉。 */}
        <div className="flex shrink-0 px-6 pb-[calc(40px+env(safe-area-inset-bottom))] pt-4 land:pb-[calc(10px+env(safe-area-inset-bottom))] land:pt-2">
          <div inert={current === 0} aria-hidden={current === 0}
            className={`flex basis-0 overflow-hidden transition-[flex-grow,margin,opacity] duration-[250ms] ease-out motion-reduce:transition-none ${current > 0 ? 'mr-3 grow opacity-100' : 'mr-0 grow-0 opacity-0'}`}>
            <button type="button" onClick={() => go(current - 1)} className={`${BUTTON_CLASS} whitespace-nowrap bg-white`}>
              上一步
            </button>
          </div>
          <button type="button" onClick={() => (current === last ? onClose() : go(current + 1))}
            className={`${BUTTON_CLASS} basis-0 whitespace-nowrap bg-blue`}>
            {current === last ? '開始使用' : '下一步'}
          </button>
        </div>
      </div>
    </div>
  )
}
