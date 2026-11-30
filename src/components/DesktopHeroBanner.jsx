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

export default function DesktopHeroBanner({ heroes }) {
  const frameRef = useRef(null)
  const [index, setIndex] = useState(0)
  const [slideWidth, setSlideWidth] = useState(0)
  const reducedMotion = usePrefersReducedMotion()
  const GAP = 24

  useEffect(() => {
    const el = frameRef.current
    if (!el) return
    const update = () => setSlideWidth(el.clientWidth)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  function goTo(i) {
    setIndex((i + heroes.length) % heroes.length)
  }

  return (
    <div className="relative w-full">
      <div ref={frameRef} className="w-full overflow-hidden">
        <div
          className="hero-track"
          style={{
            gap: `${GAP}px`,
            transform: `translateX(-${index * (slideWidth + GAP)}px)`,
            transition: reducedMotion ? 'none' : 'transform .55s cubic-bezier(.4,0,.2,1)',
          }}
        >
          {heroes.map((hero, i) => (
            <div
              key={hero.desktop.dotLabel}
              className="shrink-0"
              style={{ width: slideWidth || '100%' }}
              aria-hidden={i !== index}
              inert={i !== index}
            >
              <DesktopHeroSlide hero={hero} headingTag={i === 0 ? 'h1' : 'h2'} />
            </div>
          ))}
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
            onClick={() => goTo(i)}
          />
        ))}
      </div>

      <button
        type="button"
        aria-label="上一張"
        onClick={() => goTo(index - 1)}
        className="hero-arrow hero-arrow--prev"
      >
        <ChevronLeftIcon className="h-5 w-5" />
      </button>
      <button
        type="button"
        aria-label="下一張"
        onClick={() => goTo(index + 1)}
        className="hero-arrow hero-arrow--next"
      >
        <ChevronLeftIcon className="h-5 w-5 -scale-x-100" />
      </button>
    </div>
  )
}
