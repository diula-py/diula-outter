/**
 * 米色圓角膠囊按鈕：icon + 文字並排靠左（比照 design.md／inner：
 * 90px 高（新版設計稿；原 100）、30px 40px padding、icon 與文字間 gap 40px），咖啡色細框。
 * 寬度不到 380 的螢幕 padding 與 gap 縮成 20，「非證件類拾獲物登錄」才排得進一行。
 * 兩種用法：
 *   1. 內部路由 / 動作 → 傳 onClick（渲染成 <button>）
 *   2. 外部頁面連結   → 傳 href（渲染成 <a>，整頁跳轉、可中鍵開新分頁）
 * props: icon, label, onClick?, href?, external?, dimmed?, tour?（聚光燈導覽用的 data-tour 值）
 * dimmed：看起來是停用的（變淡），但仍可以按——用來在離線時按到需要網路的功能，而不是完全沒反應。
 * 2026-11：原本試過加 primary 讓其中一顆變實色底當主要 CTA，使用者確認照設計稿的 CSS
 *   全部按鈕都同一個樣式，拿掉了（見 git log，這段 UI 討論沒有另外留文件記錄）。
 *
 * 2026-12 桌機版（lg:）：照首頁 Banner／卡片改版規格補 lg: 尺寸——93px 高、2px 黑框、
 * 底色 #F0ECDC（hover #EBE2D0＋邊框變 #3E2411）、左 padding 41px、icon 縮到 28px（2026-11-30 使用者要求改回跟手機一樣 40px）、
 * icon 與文字間距 41px、文字 16px/700/#3E2411。
 * 2026-11-30 使用者調整：底色改全站米色 #F3F0E1、hover 底色改 #eee8d7（同手機）；框改 1px 品牌咖啡色（#492c13）、文字改 500／#492c13（跟個人頁按鈕同字重）。規格書兩張卡片的按鈕是同一個樣式
 * （不像舊版黑框／咖啡框分開），所以拿掉 lgBorder 的顏色切換，兩張卡片都吃這組。
 * ≤600px（規格書定義的子斷點，目前整塊卡在 lg:≥1024 才顯示，所以實際上摸不到，
 * 先做好等之後開放更窄寬度時生效）：icon／文字間距縮到 20px、左 padding 縮到 24px。
 */
const BASE_CLASS =
  'flex h-[90px] w-full items-center gap-5 rounded-[50px] px-5 min-[380px]:gap-10 min-[380px]:px-10 land:h-[88px] land:py-5 ' +
  'lg:h-[93px] lg:gap-[41px] lg:rounded-full lg:border lg:border-brown lg:bg-card lg:pl-[41px] lg:pr-6 lg:py-0 ' +
  'lg:text-base lg:font-medium lg:text-brown ' +
  '[@media(max-width:600px)]:lg:gap-5 [@media(max-width:600px)]:lg:pl-6 ' +
  'border border-brown bg-card text-base font-medium text-brown no-underline ' +
  'transition hover:bg-[#eee8d7] lg:hover:border-[#492C13] active:scale-[.985] ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown'

/**
 * tabletCard：平板版（tab:）改成直式卡片（2026-12 iPad Pro 11" 設計稿 Frame 18/26/27）：
 * 圓角 50、padding 30 20、icon 40 在上、文字 20/500 在下、間距 20，內容垂直置中。寬度由外層 grid 決定。
 * 高度：true＝142（尋找頁三欄 230 寬）；'tall'＝160（拾獲頁兩欄 330 寬，內容 140 高、上下各多 10，使用者定案置中）。
 * gap／px 加 !：手機版的 min-[380px]:gap-10/px-10 在平板寬度也成立，不加會跟 tab: 打架。
 */
const TABLET_CARD_CLASS =
  ' tab:flex-col tab:justify-center tab:gap-5! tab:px-5! tab:py-[30px] tab:text-xl'

function Inner({ icon, label, tabletCard }) {
  return (
    <>
      <img src={icon} alt="" aria-hidden="true" className="h-10 w-10 shrink-0 object-contain" />
      {/* nowrap：「Threads 尋找遺失物」在站上字型 20px 量起來 191 寬，比卡片內容區 190 多 1px 會折行；
          不折行的話只會往左右 padding 各吃 0.5px，看不出來 */}
      <span className={tabletCard ? 'tab:whitespace-nowrap tab:text-center' : undefined}>{label}</span>
    </>
  )
}

export default function PillButton({ icon, label, onClick, href, external, dimmed, tour, tabletCard }) {
  const className = tabletCard
    ? BASE_CLASS + TABLET_CARD_CLASS + (tabletCard === 'tall' ? ' tab:h-[160px]' : ' tab:h-[142px]')
    : BASE_CLASS

  if (href) {
    return (
      <a
        href={href}
        data-tour={tour}
        className={className}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        <Inner icon={icon} label={label} tabletCard={tabletCard} />
      </a>
    )
  }

  return (
    <button type="button" onClick={onClick} data-tour={tour} aria-disabled={dimmed || undefined} className={dimmed ? `${className} opacity-40` : className}>
      <Inner icon={icon} label={label} tabletCard={tabletCard} />
    </button>
  )
}
