/**
 * 共用 icon 元件。全部改用 inner（diula-inner）的原始 PNG 素材，跟 inner 畫面
 * 逐像素一致；不再是可變色的 inline SVG，className 只控制尺寸（text-* 顏色類
 * 對 <img> 沒有作用，留著也無妨，純粹是既有呼叫端沒清乾淨的殘留 class）。
 * 用法：<CalendarIcon className="h-9 w-9" />
 */
import { asset } from '../lib/asset'

function Icon({ src, alt = '', className, ...props }) {
  return <img src={asset(src)} alt={alt} aria-hidden={alt ? undefined : 'true'} className={`object-contain ${className || ''}`} {...props} />
}

export function ChevronLeftIcon(props) {
  return <Icon src="/icons/chevron-left.png" {...props} />
}

export function HouseIcon(props) {
  return <Icon src="/icons/house.png" {...props} />
}

export function ChevronDownIcon(props) {
  return <Icon src="/icons/chevron-down.png" {...props} />
}

export function CalendarIcon(props) {
  return <Icon src="/icons/calendar.png" {...props} />
}

export function LocationIcon(props) {
  return <Icon src="/icons/location.png" {...props} />
}

export function CircleCheckIcon(props) {
  return <Icon src="/icons/circle-check.png" {...props} />
}

export function MagnifyingGlassIcon(props) {
  return <Icon src="/icons/search.png" {...props} />
}

export function CubesIcon(props) {
  return <Icon src="/icons/cubes.png" {...props} />
}

export function FolderIcon(props) {
  return <Icon src="/icons/folder-closed.png" {...props} />
}

export function UserRegularIcon(props) {
  return <Icon src="/icons/user.png" {...props} />
}

export function WandIcon(props) {
  return <Icon src="/icons/wand.png" {...props} />
}

/**
 * AI 辨識過場的魔法棒（2026-11）：形狀同 wand.png，改成 inline SVG 讓三顆星星可以分開閃爍
 * （動畫在 index.css 的 .diula-wand）。
 * 顏色：SVG 用 currentColor，跟著這裡的 text-brown（同 wand.png 的咖啡色）。
 */
export function WandSparkleIcon({ className }) {
  return (
    <svg className={`diula-wand text-brown ${className || ''}`} viewBox="0 0 640 640" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
      {/*!Font Awesome Free 7.3.1 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free Copyright 2026 Fonticons, Inc.*/}
      {/* 魔法棒（不動） */}
      <path d="M492 64C503 64 513.6 68.4 521.5 76.2L563.8 118.5C571.6 126.4 576 137 576 148C576 159 571.6 169.6 563.8 177.5L475.6 265.7L374.3 164.4L462.5 76.2C470.4 68.4 481 64 492 64zM76.2 462.5L340.4 198.3L441.7 299.6L177.5 563.8C169.6 571.6 159 576 148 576C137 576 126.4 571.6 118.5 563.8L76.2 521.5C68.4 513.6 64 503 64 492C64 481 68.4 470.4 76.2 462.5z" />
      {/* 三顆星星（會閃） */}
      <path className="sparkle sparkle--big" d="M142.7 105.7L164.2 155.8L214.3 177.3C220.2 179.8 224 185.6 224 192C224 198.4 220.2 204.2 214.3 206.7L164.2 228.2L142.7 278.3C140.2 284.2 134.4 288 128 288C121.6 288 115.8 284.2 113.3 278.3L91.8 228.2L41.7 206.7C35.8 204.2 32 198.4 32 192C32 185.6 35.8 179.8 41.7 177.3L91.8 155.8L113.3 105.7C115.8 99.8 121.6 96 128 96C134.4 96 140.2 99.8 142.7 105.7z" />
      <path className="sparkle sparkle--top" d="M295.4 37L310.2 73.8L347 88.6C350 89.8 352 92.8 352 96C352 99.2 350 102.2 347 103.4L310.2 118.2L295.4 155C294.2 158 291.2 160 288 160C284.8 160 281.8 158 280.6 155L265.8 118.2L229 103.4C226 102.2 224 99.2 224 96C224 92.8 226 89.8 229 88.6L265.8 73.8L280.6 37C281.8 34 284.8 32 288 32C291.2 32 294.2 34 295.4 37z" />
      <path className="sparkle sparkle--low" d="M496 368C502.4 368 508.2 371.8 510.7 377.7L532.2 427.8L582.3 449.3C588.2 451.8 592 457.6 592 464C592 470.4 588.2 476.2 582.3 478.7L532.2 500.2L510.7 550.3C508.2 556.2 502.4 560 496 560C489.6 560 483.8 556.2 481.3 550.3L459.8 500.2L409.7 478.7C403.8 476.2 400 470.4 400 464C400 457.6 403.8 451.8 409.7 449.3L459.8 427.8L481.3 377.7C483.8 371.8 489.6 368 496 368z" />
    </svg>
  )
}

/**
 * 2026-12 桌機版首頁 Banner 特色標籤用的線條圖示：跟其他 icon 不同，這組是手畫的
 * inline SVG（stroke=currentColor，不是固定色 PNG）——Banner 標籤規格要求「16px 線條
 * 圖示（stroke #6B5538）」，顏色要跟著文字走，PNG 素材沒有對應的這幾個圖案可用。
 * 用法：<ClockIcon className="h-4 w-4" />，顏色由外層 text-[...] 決定。
 */
function LineIcon({ className, children }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export function ClockIcon(props) {
  return (
    <LineIcon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3.2 1.8" />
    </LineIcon>
  )
}

export function RefreshIcon(props) {
  return (
    <LineIcon {...props}>
      <path d="M4.5 12a7.5 7.5 0 0 1 13-5.1l1.5 1.5" />
      <path d="M19 4.8v3.6h-3.6" />
      <path d="M19.5 12a7.5 7.5 0 0 1-13 5.1L5 15.6" />
      <path d="M5 19.2v-3.6h3.6" />
    </LineIcon>
  )
}

export function PeopleIcon(props) {
  return (
    <LineIcon {...props}>
      <circle cx="9" cy="8.2" r="2.7" />
      <path d="M3.8 18.5c.6-3 2.6-4.8 5.2-4.8s4.6 1.8 5.2 4.8" />
      <circle cx="16.3" cy="9" r="2.1" />
      <path d="M14.8 13.9c1.9.3 3.3 1.8 3.8 4.3" />
    </LineIcon>
  )
}

export function ShieldCheckIcon(props) {
  return (
    <LineIcon {...props}>
      <path d="M12 3.3l6.3 2.5v5.3c0 4.1-2.7 6.9-6.3 8.1-3.6-1.2-6.3-4-6.3-8.1V5.8L12 3.3z" />
      <path d="M9 12.2l2.1 2.1 3.9-4.3" />
    </LineIcon>
  )
}

export function BuildingIcon(props) {
  return (
    <LineIcon {...props}>
      <path d="M4 20.5h16" />
      <path d="M5.5 20.5V9.3L12 4.5l6.5 4.8v11.2" />
      <path d="M9.8 20.5v-5.2h4.4v5.2" />
    </LineIcon>
  )
}

export function PlusIcon(props) {
  return <Icon src="/icons/plus.png" {...props} />
}

export function PersonChalkboardIcon(props) {
  return <Icon src="/icons/person-chalkboard.png" {...props} />
}

export function XmarkIcon(props) {
  return <Icon src="/icons/xmark.png" {...props} />
}

/**
 * DiuLa! 品牌標記（地標＋放大鏡＋點，整體像驚嘆號）。無圖時的縮圖／預覽 placeholder 用。
 * 用官方 PNG 素材（public/icons/diula-icon.png）；className 控制尺寸，需淡化用 opacity-*。
 */
export function DiulaPinIcon({ className = '', ...props }) {
  return (
    <img
      src={asset('/icons/diula-icon.png')}
      alt=""
      aria-hidden="true"
      className={`object-contain ${className}`}
      {...props}
    />
  )
}
