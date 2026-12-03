import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ChevronLeftIcon, HouseIcon } from '../components/icons'
import BackToTopButton from '../components/BackToTopButton'
import OnceTip from '../components/OnceTip'
import { TIP_NOT_MINE } from '../lib/tours'
import { Overlay, WireDialog, DialogTitle, DialogButton } from '../components/DialogKit'
import { XmarkIcon } from '../components/icons'
import DesktopTopNav from '../components/DesktopTopNav'
import DesktopFooter from '../components/DesktopFooter'
import { itemTitle } from '../lib/text'
import { isStrongMatch, queryDistrict } from '../lib/strongMatch'
import { asset } from '../lib/asset'
import { useLeaveIfHandled, markLostHandled } from '../lib/handledLost'

const SOURCES = [
  { key: 'npa', label: '警政署' },
  { key: 'metro', label: '北捷' },
  { key: 'hsr', label: '高鐵' },
  { key: 'diula', label: 'DiuLa!' },
]

// 「都沒有我的物品」膠囊：滑到第 7 筆（第 7 張卡片進入畫面）才浮現，往回滑到它上方就收起；
// 這個分頁不到 7 筆（含沒有結果）時一進來就顯示。換分頁重新判斷。
const SHOW_AT = 7

const fmtDate = (s) => (s ? String(s).slice(0, 10).replaceAll('-', '/') : '')

// 沒有圖（北捷／高鐵一律沒有；警政署、DiuLa! 部分沒有）或圖載入失敗 → 藍底驚嘆號 logo（同我的遺失物列表的預設圖）
function ResultThumb({ src, size = 100 }) {
  const [broken, setBroken] = useState(false)
  const ok = src && /^https?:\/\//.test(src) && !broken
  return (
    <div className="shrink-0 overflow-hidden rounded-[10px] bg-card" style={{ height: size, width: size }}>
      {ok ? (
        <img src={src} alt="" className="h-full w-full object-cover" onError={() => setBroken(true)} />
      ) : (
        <img src={asset('/icons/logo2.png')} alt="" className="h-full w-full object-cover" />
      )}
    </div>
  )
}

export default function ResultsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const results = location.state?.results || []

  // 預設選第一個「有結果」的來源；若之前選過（存在 history state）則沿用，
  // 這樣點進詳情再返回時不會跳回預設分頁。
  const firstWith = SOURCES.find((s) => results.some((r) => r.item?.source === s.key))
  const [source, setSource] = useState(location.state?.source || firstWith?.key || 'diula')
  // 這筆已發協尋文／開自動推播（只能擇一）→ 退回來也不顯示，直接換成首頁
  const handled = useLeaveIfHandled(location.state?.lostId)
  const [sosOpen, setSosOpen] = useState(false)
  const [homeConfirm, setHomeConfirm] = useState(false)

  // 切換分頁：記進當前 history entry 的 state（保留 results），返回時還原。
  function selectSource(key) {
    setSource(key)
    navigate(location.pathname + location.search, {
      replace: true,
      state: { ...location.state, source: key },
    })
  }

  const list = useMemo(
    () => results.filter((r) => r.item?.source === source),
    [results, source],
  )
  // 同一種物品＋同一個行政區／捷運路線 → 卡片底色改米色（見 lib/strongMatch.js）
  const district = queryDistrict(location.state?.query)

  // 手機版／桌機版的清單容器各自一個 ref：同一時間只有一個斷點實際顯示（另一個是
  // display:none），checkOne() 用 offsetParent 判斷哪個才是目前真的顯示的那個，
  // 兩邊共用同一條「捲到第 7 筆才浮現、不到 7 筆一進來就顯示」的規則。
  const listRef = useRef(null)
  const desktopListRef = useRef(null)
  const [showNotMine, setShowNotMine] = useState(false)
  useEffect(() => {
    function checkOne(ref) {
      const el = ref.current
      if (!el || el.offsetParent === null) return null // 這個斷點目前沒有顯示
      const card = el.children[SHOW_AT - 1]
      return list.length < SHOW_AT || !card || card.getBoundingClientRect().top < window.innerHeight
    }
    function check() {
      setShowNotMine(checkOne(listRef) ?? checkOne(desktopListRef) ?? false)
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return () => {
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
  }, [source, list.length])

  // 桌機版頁尾快捲進畫面時，浮動的「都沒有我的物品」膠囊要先讓開，不然會蓋到頁尾。
  // 2026-11：原本只靠 lg:pb-[200px] 多留視窗高度去「賭」頁尾一定留在膠囊上方，但不同
  // 瀏覽器縮放／實際可視高度換算下來還是會不夠，數字抓再大都只是賭得更大而已。改成
  // 跟上面 showNotMine 同一招：捲動時直接量頁尾「真正的」邊界位置——頁尾下緣一旦
  // 進到膠囊自己站的那塊（離視窗底部 110px＋留 20px 餘裕）才讓開，不是頁尾一出現在
  // 畫面裡（哪怕還離很遠）就收起，不然清單很短、頁尾提早出現時膠囊會莫名消失。
  const desktopFooterRef = useRef(null)
  const [footerNear, setFooterNear] = useState(false)
  // 2026-12：清單很短、整頁不用捲時（min-h-screen 讓頁尾一定貼在視窗底），頁尾一直都在
  // 膠囊那塊，照下面的規則膠囊會永遠藏著。這種情況改成不藏，把膠囊往上抬到頁尾上方 20px。
  const [footerLift, setFooterLift] = useState(0)
  useEffect(() => {
    function check() {
      const el = desktopFooterRef.current
      if (!el || el.offsetParent === null) { setFooterNear(false); setFooterLift(0); return }
      const rect = el.getBoundingClientRect()
      const scrollable = document.documentElement.scrollHeight > window.innerHeight + 1
      if (!scrollable) {
        setFooterNear(false)
        // 膠囊原本離視窗底 40px（bottom-10）；頁尾頂端離視窗底多少，就再往上抬多少－20 的餘裕
        // 量 <footer> 本體（米色那塊），不是外層包裝：DesktopFooter 自帶上邊距，量外層會抬太高
        const top = (el.firstElementChild || el).getBoundingClientRect().top
        setFooterLift(Math.max(0, window.innerHeight - top - 20))
        return
      }
      setFooterLift(0)
      // 單看「下緣有沒有超過 innerHeight-130」不夠──頁尾還遠在螢幕下方沒捲到時，
      // 它的 bottom 座標也是一個遠大於 innerHeight 的數字，一樣會被誤判成「靠近了」。
      // 要兩個條件都成立：頁尾已經開始進到畫面裡，而且下緣深到膠囊自己站的那塊。
      setFooterNear(rect.top < window.innerHeight && rect.bottom > window.innerHeight - 130)
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return () => {
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
    // 換分頁時清單長短會變、頁尾位置跟著變，但不一定有 scroll 事件 → 要重新量，
    // 不然從長清單切回短清單時 footerNear 會停在舊值，膠囊直接疊在頁尾上。
  }, [source, list.length])

  const emptyBox =
    // 平板／手機橫放的清單是 2 欄 grid：0 筆時這塊要跨兩欄、置中，不然會縮在左欄
    'box-border w-full rounded-[10px] border border-black bg-input px-5 py-[30px] text-center text-sm font-medium leading-normal opacity-70 land:col-span-full land:max-w-[340px] land:justify-self-center md:col-span-full md:max-w-[340px] md:justify-self-center'

  if (handled) return null
  // 直接開網址（沒有比對資料）→ 回首頁；有資料但 0 筆照常顯示，下方有引導文字
  if (!location.state) return <Navigate to="/" replace />

  return (
    <>
    {/* ======== 手機／手機橫放：維持原本版型，桌機（lg:）整個藏起來 ======== */}
    <div className="mx-auto flex min-h-[calc(100dvh-var(--top-inset))] w-full max-w-[393px] flex-col items-center bg-paper pb-[calc(100px+env(safe-area-inset-bottom))] land:max-w-none md:max-w-[700px] lg:hidden">
      {/* Header 80px：標題＋右上角「回首頁」（先跳確認彈窗）；沒有返回鍵（inner page-06） */}
      <header className="safe-header relative z-10 w-full shrink-0 rounded-b-[20px] bg-card [--header-h:80px] land:[--header-h:64px]">
        <div className="relative flex h-full items-center justify-center">
          <h1 className="text-xl font-bold text-brown">比對結果</h1>
          <button
            type="button"
            onClick={() => setHomeConfirm(true)}
            aria-label="回首頁"
            className="back-hit absolute right-[22px] top-1/2 h-[30px] w-[30px] -translate-y-1/2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
          >
            <HouseIcon className="h-[30px] w-[30px]" />
          </button>
        </div>
      </header>

      {/* 來源分頁：4 顆 80×45、間距 10、置中；DiuLa! 那顆用最大 54×24 的 logo 圖。
          窄螢幕（放不下 350）4 顆平均縮小，文字仍置中。
          平板直式與手機橫式：外框跟卡片同寬（最寬 708），4 顆平分、間距 14、高 50、字 18，兩側對齊卡片 */}
      <div className="mt-5 flex w-[calc(100%-40px)] max-w-[350px] shrink-0 justify-center gap-[10px] land:mt-3 land:max-w-[708px] land:gap-[14px] md:max-w-[708px] md:gap-[14px]">
        {SOURCES.map((s) => {
          const active = source === s.key
          const isDiula = s.key === 'diula'
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => selectSource(s.key)}
              aria-pressed={active}
              aria-label={s.label}
              className={`box-border flex h-[45px] w-20 min-w-0 items-center justify-center rounded-[50px] text-base text-brown
                land:h-[50px] land:w-auto land:flex-1 land:text-lg md:h-[50px] md:w-auto md:flex-1 md:text-lg
                focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown
                ${isDiula ? 'px-[6px] py-1' : 'py-2'}
                ${active ? 'border-[1.5px] border-black bg-card font-bold' : 'border border-black bg-input font-normal'}`}
            >
              {isDiula ? (
                <img src={asset('/icons/diula-logo-cropped.png')} alt="" aria-hidden="true" className="h-6 w-full max-w-[54px] object-contain land:h-7 land:max-w-[66px] md:h-7 md:max-w-[66px]" />
              ) : (
                s.label
              )}
            </button>
          )
        })}
      </div>

      {/* 結果清單：340 寬、卡片間距 20 */}
      <div ref={listRef} className="mt-5 flex w-[calc(100%-40px)] max-w-[340px] flex-col gap-5
                                    land:mt-3 land:grid land:max-w-[708px] land:grid-cols-2 land:items-start land:gap-[14px]
                                    md:grid md:max-w-[708px] md:grid-cols-2 md:items-start md:gap-[14px]">
        {list.length === 0 && (
          <div className={emptyBox}>
            {source === 'diula' ? (
              <>
                目前站內尚無符合標籤的拾獲物，
                <br />
                DiuLa! 會持續為您比對。
                <br />
                您也可以點擊下方「都沒有我的物品」
                <br />
                開啟自動推播或發佈協尋文。
              </>
            ) : (
              '此來源沒有相符的結果'
            )}
          </div>
        )}

        {list.map((r) => {
          const it = r.item || {}
          const lines = [
            // 品名（粗體首行）：警政署去掉「拾得人拾獲：…請失主」樣板；北捷 description 為 null 時退回 free_tags[0]
            itemTitle(it),
            [[it.city, it.district].filter(Boolean).join(''), it.location_detail].filter(Boolean).join(' '),
            it.holding_place || it.station,
            // DiuLa! 拾獲物：送往哪裡（含詳細地點），要後端 /match 帶回 dropLocation 才有
            it.dropLocation && `送往：${[it.dropLocation, it.dropLocation_detail].filter(Boolean).join(' ')}`,
            fmtDate(it.found_date),
          ].filter(Boolean)
          return (
            <button
              key={it.external_id || r.id}
              type="button"
              onClick={() => navigate(`/search/results/${it.external_id || r.id}`, { state: { item: it } })}
              className={`box-border flex w-full items-center gap-[15px] rounded-[10px] border border-black ${isStrongMatch(r, district) ? 'bg-card' : 'bg-input'} p-5 text-left text-brown
                         focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown`}
            >
              <ResultThumb src={it.image_ref} />
              {/* 行高原本 = 字級，truncate 會把字形上下各切掉約 1px；改 leading-normal，
                  多出的半行距（4/3px）剛好補掉原本 6px 的 gap，卡片高度與行距維持不變 */}
              <div className="flex min-w-0 flex-1 flex-col">
                {lines.map((l, i) => (
                  <div key={i} className={i === 0 ? 'truncate text-base font-bold leading-normal' : 'truncate text-xs font-normal leading-normal opacity-70'}>
                    {l}
                  </div>
                ))}
              </div>
              <ChevronLeftIcon className="h-5 w-5 shrink-0 -scale-x-100" />
            </button>
          )
        })}
      </div>

      {/* 北捷分頁最底部：臺北捷運開放資料的顯名聲明（政府資料開放授權條款要求標示出處），
          樣式同登入頁、「我的」頁的條款連結（12/500 底線） */}
      {source === 'metro' && (
        <button
          type="button"
          onClick={() => navigate('/attribution/metro')}
          className="mt-5 text-xs font-medium text-brown underline land:mt-3
                     focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
        >
          北捷遺失物資料來源
        </button>
      )}

      {/* 回到頂部：在「都沒有我的物品」膠囊上方 15px */}
      {/* 平板／手機橫放清單是 2 欄 708 寬，按鈕跟著貼齊清單右緣，不會卡在畫面正中間 */}
      <BackToTopButton bottomClass="bottom-[calc(95px+env(safe-area-inset-bottom))]" widthClass="w-[calc(100%-40px)] max-w-[340px] land:max-w-[708px] md:max-w-[708px]" />

      {/* 都沒有我的物品：藍底膠囊 350×60（同其他主要膠囊）、陰影，浮在離視窗底部 20px（＋iOS 底部橫條安全區）。
          隱藏時淡出並往下 10px、不能點也不能用 Tab 選到；頁面底部留 100px，滑到底最後一張卡片不會被蓋住 */}
      <div className="pointer-events-none fixed bottom-[calc(20px+env(safe-area-inset-bottom))] left-1/2 z-[90] flex w-[calc(100%-40px)] max-w-[350px] -translate-x-1/2 justify-center land:bottom-[calc(10px+env(safe-area-inset-bottom))] land:max-w-[708px] md:max-w-[708px]">
        <button
          type="button"
          onClick={() => setSosOpen(true)}
          data-tip="none-results"
          aria-hidden={!showNotMine}
          tabIndex={showNotMine ? 0 : -1}
          className={`box-border flex h-[60px] w-full items-center justify-center rounded-[50px] border border-black bg-blue text-base font-medium leading-4 text-brown shadow-[0_4px_4px_rgba(0,0,0,0.25)]
                      transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown
                      ${showNotMine ? 'pointer-events-auto translate-y-0 opacity-100' : 'translate-y-[10px] opacity-0'}`}
        >
          都沒有我的物品
        </button>
      </div>
    </div>

    {/* ======== 桌機（lg:）：照 2026-11 Figma「比對結果」CSS。這頁是列表／資料格，
        不是表單，所以不走 768 置中欄那套——內容跟手機版橫式一樣貼齊左右 32~40px，
        比對卡片 2 欄排版儘量用滿寬度。狀態與邏輯（source/list/sosOpen/homeConfirm...）
        整頁共用。 ======== */}
    {/* 2026-11：拿掉原本留在這裡的 lg:pb-[200px]——頁尾一定要貼齊畫面最下緣，不能墊
        一塊空白在它下面。浮動膠囊蓋到頁尾的問題改交給下面的 footerNear 處理（捲動時
        直接量頁尾位置，真的靠近了才讓膠囊淡出），不用再犧牲頁尾的貼底來換安全距。 */}
    <div className="hidden min-h-screen w-full flex-col items-center bg-paper lg:flex">
      <DesktopTopNav />

      {/* flex-1 撐滿導覽列跟頁尾之間的空間：內容短（比如 0 筆結果）時頁尾會跟著貼齊這塊
          區域的下緣，不會內容一短就浮在半路。 */}
      <div className="flex w-full flex-1 flex-col items-center">
      <div className="mx-auto w-full max-w-[1280px] px-10 pb-10 pt-10 box-border">
        <div className="flex items-center justify-between">
          <h1 className="m-0 text-2xl font-bold text-brown">比對結果</h1>
          <button
            type="button"
            onClick={() => setHomeConfirm(true)}
            aria-label="回首頁"
            className="flex h-[30px] w-[30px] items-center justify-center"
          >
            <HouseIcon className="h-[30px] w-[30px]" />
          </button>
        </div>

        {/* 來源分頁：4 顆固定 160×56、字 18，選中態 bg-card + 1.5px 框、粗體，同手機版；DiuLa! 那顆用高 24 的 logo 圖 */}
        <div className="mt-8 flex gap-4">
          {SOURCES.map((s) => {
            const active = source === s.key
            const isDiula = s.key === 'diula'
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => selectSource(s.key)}
                aria-pressed={active}
                aria-label={s.label}
                className={`box-border flex h-14 w-40 shrink-0 items-center justify-center rounded-full text-lg text-brown
                  ${active ? 'border-[1.5px] border-black bg-card font-bold' : 'border border-black bg-[#F5F5F5] font-normal'}`}
              >
                {isDiula ? (
                  <img src={asset('/icons/diula-logo-cropped.png')} alt="" aria-hidden="true" className="h-6 w-auto max-w-[72px] object-contain" />
                ) : (
                  s.label
                )}
              </button>
            )
          })}
        </div>

        {/* 結果清單：2 欄，卡片 160×160 縮圖＋文字＋chevron */}
        <div ref={desktopListRef} className="mt-8 grid grid-cols-2 gap-6">
          {list.length === 0 && (
            <div className="col-span-2 box-border w-full rounded-[10px] border border-black bg-input px-6 py-10 text-center text-base font-medium leading-normal opacity-70">
              {source === 'diula' ? (
                <>
                  目前站內尚無符合標籤的拾獲物，
                  <br />
                  DiuLa! 會持續為您比對。
                  <br />
                  您也可以點擊下方「都沒有我的物品」
                  <br />
                  開啟自動推播或發佈協尋文。
                </>
              ) : (
                '此來源沒有相符的結果'
              )}
            </div>
          )}

          {list.map((r) => {
            const it = r.item || {}
            const lines = [
              itemTitle(it),
              [[it.city, it.district].filter(Boolean).join(''), it.location_detail].filter(Boolean).join(' '),
              it.holding_place || it.station,
              it.dropLocation && `送往：${[it.dropLocation, it.dropLocation_detail].filter(Boolean).join(' ')}`,
              fmtDate(it.found_date),
            ].filter(Boolean)
            return (
              <button
                key={it.external_id || r.id}
                type="button"
                onClick={() => navigate(`/search/results/${it.external_id || r.id}`, { state: { item: it } })}
                className={`box-border flex items-center gap-6 rounded-[10px] border border-black ${isStrongMatch(r, district) ? 'bg-card' : 'bg-[#F5F5F5]'} p-[30px] text-left text-brown transition hover:brightness-[.98]`}
              >
                <ResultThumb src={it.image_ref} size={160} />
                {/* 同手機版：leading-normal 避免 truncate 切字，gap 從 8 縮成 1，行距維持約 8 */}
                <div className="flex min-w-0 flex-1 flex-col gap-px">
                  {lines.map((l, i) => (
                    <div key={i} className={i === 0 ? 'truncate text-xl font-bold leading-normal text-brown' : 'truncate text-sm font-normal leading-normal text-brown/70'}>
                      {l}
                    </div>
                  ))}
                </div>
                <ChevronLeftIcon className="h-5 w-5 shrink-0 -scale-x-100" />
              </button>
            )
          })}
        </div>

        {source === 'metro' && (
          <button
            type="button"
            onClick={() => navigate('/attribution/metro')}
            className="mt-6 text-sm font-medium text-brown underline"
          >
            北捷遺失物資料來源
          </button>
        )}
      </div>
      </div>

      {/* 回到頂部：桌機版照手機版同一顆元件、同一條顯示規則，之前漏掉只有手機版有。
          貼在「都沒有我的物品」膠囊（70 高＋離底 40）上方 15px，寬度改用桌機 1280
          置中欄＋px-10，右緣對齊內容欄，不是手機版那個固定 340 欄。footerNear 時
          一起收起，跟下面主要的膠囊同一條規則，不然它也會蓋到頁尾。 */}
      <BackToTopButton bottomClass="bottom-[125px]" widthClass="w-full max-w-[1280px] px-10" forceHide={footerNear} />

      {/* 都沒有我的物品：改成跟手機版同樣邏輯的底部 bar（showNotMine 共用同一條規則——
          捲到第 7 筆才浮現、不到 7 筆一進來就顯示），不再是常駐貼右上角的圓鈕。
          樣式放大成貼齊桌機版內容寬度的膠囊，貼在視窗底部置中。footerNear 一為 true
          （頁尾真的捲進畫面）就跟著收起，不會蓋到頁尾。 */}
      <div style={{ bottom: 40 + footerLift }} className="pointer-events-none fixed left-1/2 z-[90] flex w-full max-w-[1280px] -translate-x-1/2 justify-center px-10 box-border">
        <button
          type="button"
          onClick={() => setSosOpen(true)}
          data-tip="none-results"
          aria-hidden={!showNotMine || footerNear}
          tabIndex={showNotMine && !footerNear ? 0 : -1}
          className={`box-border flex h-[70px] w-full max-w-[400px] items-center justify-center rounded-full border border-black bg-blue text-xl font-medium text-brown shadow-[0_4px_4px_rgba(0,0,0,0.25)]
                      transition duration-300 hover:brightness-[.98]
                      ${showNotMine && !footerNear ? 'pointer-events-auto translate-y-0 opacity-100' : 'translate-y-[10px] opacity-0'}`}
        >
          都沒有我的物品
        </button>
      </div>

      <div ref={desktopFooterRef} className="w-full">
        <DesktopFooter />
      </div>
    </div>

      {/* 小提示：第一次看到「都沒有我的物品」按鈕（跨平台結果頁一次；換平台分頁不再出現）。
          anchor="none-results" 會自動挑手機版／桌機版兩個 data-tip="none-results" 裡
          目前看得到的那個（見 OnceTip 的註解），不用放在某一個 lg: 區塊裡面。 */}
      <OnceTip name="tip_not_mine_results" anchor="none-results" show={showNotMine && !footerNear && !sosOpen && !homeConfirm}>{TIP_NOT_MINE}</OnceTip>

      {/* 「都沒有我的物品」選項彈窗（照 Figma：305×380、陰影、X 35×35 在 (12,14)、
          標題 24/700 離頂端 49、按鈕 254×70 間距 20、第一顆離頂端 105、底部留 25） */}
      {sosOpen && (
        <Overlay onClose={() => setSosOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="都沒有我的物品" className="relative box-border flex h-[380px] w-[calc(100vw-20px)] max-w-[305px] shrink-0 flex-col items-center rounded-[10px] bg-card pt-[49px] shadow-[0_4px_4px_rgba(0,0,0,0.25)]">
            <button
              type="button"
              onClick={() => setSosOpen(false)}
              aria-label="關閉"
              className="absolute left-3 top-[14px] h-[35px] w-[35px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
            >
              <XmarkIcon className="h-[35px] w-[35px]" />
            </button>
            <div className="text-center text-2xl font-bold leading-6">都沒有我的物品！</div>
            <div className="mt-8 flex w-[254px] max-w-[calc(100%-40px)] flex-col gap-5">
              {[
                { label: '開啟自動尋找並推播', tone: 'bg-blue', go: () => navigate('/search/subscribe', { state: location.state }) },
                { label: '幫我在Threads發協尋文', tone: 'bg-white', go: () => navigate('/search/sos', { state: location.state }) },
                { label: '返回首頁', tone: 'bg-white', go: () => { setSosOpen(false); setHomeConfirm(true) } },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={b.go}
                  className={`box-border flex h-[70px] items-center justify-center rounded-[50px] border border-black text-base font-medium leading-4 text-brown ${b.tone}
                              focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </Overlay>
      )}

      {/* 確認是否回首頁（inner notfound-home-confirm：300×251） */}
      {homeConfirm && (
        <WireDialog height={251} onClose={() => setHomeConfirm(false)} label="確認要返回首頁">
          <DialogTitle top={85} width={200}>是否確認要返回首頁？</DialogTitle>
          <div className="absolute left-1/2 top-[116px] w-[228px] -translate-x-1/2 text-center text-xs font-normal leading-3 opacity-70">
            提醒：返回首頁後將結束比對流程
          </div>
          {/* 結束比對流程：記下這筆已處理、用 replace 回首頁 → 返回手勢退回比對結果／確認標籤都會被換成首頁 */}
          <DialogButton left={41} top={146} width={90} onClick={() => { markLostHandled(location.state?.lostId); navigate('/', { replace: true }) }}>是</DialogButton>
          <DialogButton left={170} top={146} width={90} tone="blue" onClick={() => setHomeConfirm(false)}>否</DialogButton>
        </WireDialog>
      )}
    </>
  )
}
