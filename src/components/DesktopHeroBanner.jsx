import { useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon } from './icons'
import './DesktopHeroBanner.css'

/**
 * 桌機版首頁主打 Banner（2026-12 改版，使用者提供精確版面稿）：
 * 一張固定 400px 高、左文右圖、1094 寬的卡片，兩張（尋找／拾獲）用 transform:
 * translateX 橫向滑動切換，不是舊版的 scroll-snap（舊版用瀏覽器原生捲動，滑鼠使用者
 * 點左右箭頭時用 scrollTo 模擬，新規格明確要求用 transform 切換，兩者行為不同：
 * transform 版可以精準控制動畫曲線／時間，也比較好做「減少動態效果」停用動畫）。
 * 每張卡片的尺寸／顏色／標籤資料在 lib/homeHeroes.jsx 的 hero.desktop 欄位。
 */
function DesktopHeroSlide({ hero, headingTag: Heading }) {
  const d = hero.desktop
  const fit = d.illustration.width ? 'width' : 'height'

  return (
    <section className="hero-slide" style={{ background: d.bg }}>
      <div className="hero-slide__text">
        <Heading className="hero-slide__title">
          {d.title[0]}<br />{d.title[1]}
        </Heading>
        {d.logo && <img src={d.logo} alt="DiuLa!" className="hero-slide__logo" />}
        <p className="hero-slide__subtitle">{d.subtitle}</p>
        <div className={`hero-slide__tags hero-slide__tags--${d.tagsLayout}`}>
          {d.tags.map((tag) => (
            <span
              key={tag.label}
              className="hero-slide__tag"
              style={{ background: d.tagStyle.bg, borderColor: d.tagStyle.border }}
            >
              <tag.Icon className="hero-slide__tag-icon" />
              {tag.label}
            </span>
          ))}
        </div>
      </div>
      <img
        src={hero.image.src}
        alt=""
        aria-hidden="true"
        data-fit={fit}
        className="hero-slide__illustration"
        style={fit === 'width' ? { width: d.illustration.width, height: 'auto' } : { height: d.illustration.height, width: 'auto' }}
      />
    </section>
  )
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const onChange = (e) => setReduced(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

/**
 * 循環輪播：箭頭方向要跟畫面滑動方向一致——按「下一張」不管有沒有繞回第一張，
 * 畫面都要繼續往左滑（不能最後一張按下一張卻往右滑回去，方向相反會很怪）。
 * 做法：track 前後各多放一張複製的首／尾卡片（[尾, 原本N張, 首]），按到複製卡片
 * 那一瞬間（還是往同一個方向滑過去）再趁 transition 結束、畫面已經是複製卡片
 * （跟真卡片長得一樣）時，偷偷把 transform 無動畫跳回對應的真卡片位置，使用者
 * 看不出來接點在哪。
 */
export default function DesktopHeroBanner({ heroes }) {
  const frameRef = useRef(null)
  const n = heroes.length
  const [index, setIndex] = useState(0) // 真正的邏輯頁（給下面圓點用）
  const [pos, setPos] = useState(1) // track 裡的實際格數（0＝複製的尾，1..n＝真卡片，n+1＝複製的首）
  const [animate, setAnimate] = useState(true)
  const [paused, setPaused] = useState(false) // 滑鼠移進去／鍵盤 focus 進去時暫停自動輪播
  const busyRef = useRef(false) // 轉場動畫進行中：擋掉自動輪播／連點造成的 pos 跳號
  const [slideWidth, setSlideWidth] = useState(0)
  const reducedMotion = usePrefersReducedMotion()
  const GAP = 24

  const extended = [heroes[n - 1], ...heroes, heroes[0]]

  useEffect(() => {
    const el = frameRef.current
    if (!el) return
    const update = () => setSlideWidth(el.clientWidth)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  function goToIndex(i) {
    if (busyRef.current) return
    const wrapped = (i + n) % n
    busyRef.current = true
    setAnimate(true)
    setIndex(wrapped)
    setPos(wrapped + 1)
  }

  function step(delta) {
    if (busyRef.current) return
    busyRef.current = true
    setAnimate(true)
    setIndex((i) => (i + delta + n) % n)
    setPos((p) => p + delta)
  }

  // 滑到複製卡片那格之後，趁 transition 結束（還沒畫下一幀）把動畫關掉、
  // 瞬間跳回對應的真卡片格——複製卡片跟真卡片長得一模一樣，使用者看不出來跳過。
  function handleTransitionEnd(e) {
    if (e.target !== e.currentTarget) return
    if (pos === 0) { setAnimate(false); setPos(n) }
    else if (pos === n + 1) { setAnimate(false); setPos(1) }
    busyRef.current = false
  }

  // 自動輪播：每 6 秒往下一張（跟按「下一張」箭頭同一套邏輯，會一起繞圈）。
  // 滑鼠移進 banner 或鍵盤 focus 到裡面（按箭頭／圓點）就暫停，離開才繼續；
  // 使用者設定「減少動態效果」就整個不自動播。
  useEffect(() => {
    if (reducedMotion || paused || n <= 1) return
    const id = setInterval(() => {
      if (busyRef.current) return
      busyRef.current = true
      setAnimate(true)
      setIndex((i) => (i + 1) % n)
      setPos((p) => p + 1)
    }, 6000)
    return () => clearInterval(id)
  }, [reducedMotion, paused, n])

  return (
    <div
      className="relative w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false) }}
    >
      <div ref={frameRef} className="w-full overflow-hidden">
        <div
          className="hero-track"
          onTransitionEnd={handleTransitionEnd}
          style={{
            gap: `${GAP}px`,
            transform: `translateX(-${pos * (slideWidth + GAP)}px)`,
            transition: reducedMotion || !animate ? 'none' : 'transform .55s cubic-bezier(.4,0,.2,1)',
          }}
        >
          {extended.map((hero, i) => {
            const isClone = i === 0 || i === n + 1
            const origIdx = i === 0 ? n - 1 : i === n + 1 ? 0 : i - 1
            return (
              <div
                key={i}
                className="shrink-0"
                style={{ width: slideWidth || '100%' }}
                aria-hidden={isClone || origIdx !== index}
                inert={isClone || origIdx !== index}
              >
                <DesktopHeroSlide hero={hero} headingTag={!isClone && origIdx === 0 ? 'h1' : 'h2'} />
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-3 flex justify-center gap-2">
        {heroes.map((hero, i) => (
          <button
            key={hero.desktop.dotLabel}
            type="button"
            className="hero-dot"
            aria-current={i === index}
            aria-label={`第 ${i + 1} 張：${hero.desktop.dotLabel}`}
            onClick={() => goToIndex(i)}
          />
        ))}
      </div>

      <button
        type="button"
        aria-label="上一張"
        onClick={() => step(-1)}
        className="hero-arrow hero-arrow--prev"
      >
        <ChevronLeftIcon className="h-5 w-5" />
      </button>
      <button
        type="button"
        aria-label="下一張"
        onClick={() => step(1)}
        className="hero-arrow hero-arrow--next"
      >
        <ChevronLeftIcon className="h-5 w-5 -scale-x-100" />
      </button>
    </div>
  )
}
