import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SectionTitle from './SectionTitle'
import PillButton from './PillButton'
import AddFriendBanner from './AddFriendBanner'
import DesktopTopNav from './DesktopTopNav'
import DesktopHeroBanner from './DesktopHeroBanner'
import DesktopFooter from './DesktopFooter'
import { WireDialog, DialogTitle, DialogButton } from './DialogKit'
import { useOnline } from '../lib/useOnline'
import { asset } from '../lib/asset'
import { FIND_ITEMS, REGISTER_ITEMS } from '../lib/homeMenuItems'
import { FIND_HERO, FOUND_HERO } from '../lib/homeHeroes'
import { openTour } from '../lib/tours'
import FloatingStickers from './FloatingStickers'

// hero.bg 有半透明色（尋找＝rgba 黃 60%），直接當底色的話後面的漂浮貼紙（FloatingStickers）
// 會透出來。底下先墊一層白色（＝頁面底色，看起來完全一樣），貼紙就會被 Banner 擋住。
const heroBg = (bg) => ({ background: `linear-gradient(${bg}, ${bg}), #fff` })

/**
 * 底部「拾獲／尋找」兩個分頁共用的骨架。
 * 2026-11：原本合併成一頁的首頁（尋找遺失物＋登錄拾獲物兩個 section）拆成兩個獨立分頁、
 * 底部 TabBar 從 2 分頁（首頁／個人）改成 3 分頁（拾獲／尋找／個人）。兩頁除了標題跟按鈕清單
 * 不一樣，其餘（頂部 banner、AddFriendBanner、離線提示彈窗）完全相同，抽成這支共用——
 * 之後要幫兩頁加插圖卡片之類的裝飾，改這裡一次就蓋到兩頁。
 *
 * props: title（SectionTitle 文字）、items（PillButton 清單，格式同 lib/homeMenuItems 的
 *   FIND_ITEMS/REGISTER_ITEMS）、hero（選填）——頂部插圖卡片：{ bg（底色）,
 *   image: { src, size, right, textRight }（插圖設計稿邊長、離右框距離、左邊文字最寬到哪；
 *   窄螢幕卡片變窄時插圖跟著縮小，不壓到文字；垂直置中）, content（卡片左邊的文字 JSX）}、
 *   tour（這個分頁的使用教學：'find' 或 'found'，標題旁的問號鈕點了會重看，見 lib/tabTours.jsx）。
 *
 * 2026-11 加的桌機版（lg:）：拿到正式 Figma 桌機設計稿後，上面這套手機版插圖
 * hero 在桌機整個換掉，改成「上方導覽列＋淺藍 Hero 文案區＋白色卡片」。一開始桌機版
 * 也維持拆開（這個分頁的卡片只放這個分頁的按鈕），但使用者後來定案：桌機版要把
 * 「尋找遺失物」跟「登錄拾獲物」合併顯示在同一頁——手機版仍維持拆開成拾獲／尋找
 * 兩個分頁（3 分頁 TabBar 不動）。所以桌機區塊改成直接 import FIND_ITEMS／
 * REGISTER_ITEMS 畫兩張卡片，不吃 items/title 以外的 props，/ 和 /found 在桌機
 * 寬度下會渲染出一模一樣的畫面。
 */
export default function HomeTabPage({ title, items, hero, tour }) {
  const navigate = useNavigate()
  const online = useOnline()
  const [offlineNotice, setOfflineNotice] = useState('') // 離線時按到需要網路的功能 → 彈窗顯示功能名稱

  // 平板版改版（2026-12 iPad Pro 11" 設計稿）：hero 有帶 tablet 才套用新版 Banner／插圖卡／卡片按鈕。
  // 尋找＝三顆 230×142（間距 14.5、標題到按鈕 34）；拾獲＝兩顆 330×160（間距 60、標題到按鈕 25）。
  const tablet = Boolean(hero?.tablet)
  const twoCards = hero?.tablet?.cards === 'two'
  const tabletGrid = twoCards
    ? ' tab:mt-[25px] tab:grid tab:grid-cols-2 tab:gap-[60px]'
    : ' tab:mt-[34px] tab:grid tab:grid-cols-3 tab:gap-[14.5px]'

  const renderItem = (item, tabletCard = false) => {
    const blocked = item.needsOnline && !online
    return (
      <PillButton
        key={item.label}
        icon={item.icon}
        label={item.label}
        href={item.href}
        dimmed={blocked}
        tour={item.tour}
        tabletCard={tabletCard && (twoCards ? 'tall' : true)}
        onClick={blocked ? () => setOfflineNotice(item.label) : item.to ? () => navigate(item.to) : undefined}
      />
    )
  }

  return (
    <>
    {/* 背景漂浮貼紙：fixed、z-index -1，在內容後面（見 FloatingStickers 註解） */}
    <FloatingStickers />
    <div className="flex flex-col items-center lg:block">
      {/* ======== 手機／手機橫放：維持原本版型，桌機（lg:）整個藏起來 ======== */}
      <div className="flex w-full flex-col items-center lg:hidden">
        {/* 頂部 banner（設計稿 Group 17）：淺藍、下圓角 20、100px 高；logo 維持 106×35、離底 10（使用者指定不照設計稿縮小）。
            每頁只有一個 section，不像舊版合併首頁要用 land: 2 欄 grid，header 不用另外 full-bleed。 */}
        {/* 平板版（tablet）：設計稿寬 720、高 117、logo 179×58、離底 17。AppLayout 平板外框只有
            700 寬，720 的 header 靠父層 items-center 兩邊各凸出 10px 置中。 */}
        <header className={`safe-header flex w-full items-end justify-center rounded-b-[20px] bg-blue pb-[10px] [--header-h:100px] land:[--header-h:76px]${tablet ? ' tab:w-[720px] tab:shrink-0 tab:pb-[17px] tab:[--header-h:117px]' : ''}`}>
          <div className={`flex h-[35px] w-[106px] items-center justify-center overflow-hidden${tablet ? ' tab:h-[58px] tab:w-[179px]' : ''}`}>
            <img src={asset('/icons/diula-logo.png')} alt="DiuLa!" className="w-full" />
          </div>
        </header>

        {/* LINE 登入但還沒加官方帳號好友才會出現（見 AddFriendBanner） */}
        <AddFriendBanner />

        {/* 插圖卡片（設計稿 Rectangle 111）：350×190、1px 咖啡框、圓角 10；底色每頁不同
            （尋找＝黃、拾獲＝綠），左邊放文字（各頁自己傳 hero.content）、右邊放插圖。
            純裝飾，橫式矮螢幕直接藏起來，把高度讓給下面真正有功能的按鈕。 */}
        {hero && (
          <div
            className={`relative mt-[18px]${tablet ? ' tab:hidden' : ''}  h-[190px] w-[calc(100%-40px)] max-w-[350px] overflow-hidden rounded-[10px] border border-brown land:hidden md:max-w-[500px]`}
            style={heroBg(hero.bg)}
          >
            <img
              src={hero.image.src}
              alt=""
              aria-hidden="true"
              className="absolute top-1/2 aspect-square -translate-y-1/2 object-contain"
              style={{ width: `min(${hero.image.size}px, calc(100% - ${hero.image.textRight + hero.image.right}px))`, right: hero.image.right }}
            />
            <div className="relative h-full text-brown">{hero.content}</div>
          </div>
        )}

        {/* 平板版插圖卡片（設計稿 Rectangle 111）：719×390、灰底無框、圓角 10，離 header 50。
            插圖沿用手機版會動的 SVG，放左邊；文字靠右（見 lib/homeHeroes.jsx 的 tablet）。 */}
        {tablet && (
          <div
            className="relative mt-[50px] hidden h-[390px] w-[719px] shrink-0 overflow-hidden rounded-[10px] tab:block"
            style={heroBg(hero.tablet.bg)}
          >
            <img
              src={hero.image.src}
              alt=""
              aria-hidden="true"
              className={`absolute aspect-square object-contain${hero.tablet.image.flip ? ' -scale-x-100' : ''}`}
              style={{ width: hero.tablet.image.size, left: hero.tablet.image.left, top: hero.tablet.image.top }}
            />
            <div className="relative h-full text-brown">{hero.tablet.content}</div>
          </div>
        )}

        {/* 內容欄 350 寬（窄螢幕左右各留 20）。橫式矮螢幕把按鈕排成兩欄，不然只有兩顆按鈕
            堆疊起來也要捲動，違背 land: 本來要解決的問題。
            平板（tab:）不排兩欄：膠囊直的一排，寬度跟上面的 hero 卡一樣 500。 */}
        {/* 平板版（tablet）：按鈕改成卡片橫排（尋找三欄、拾獲兩欄，總寬跟插圖卡差不多 719／720）；
            標題文字離插圖卡 54（設計稿 Frame 22 置中位置換算），到按鈕的距離見上面 tabletGrid。 */}
        <section className={`mt-[25px] w-[calc(100%-40px)] max-w-[350px] land:mt-[18px] land:w-full land:max-w-[700px] ${tablet ? 'tab:mt-[54px] tab:w-[719px] tab:max-w-none tab:shrink-0' : 'tab:max-w-[500px]'}`}>
          <SectionTitle onHelp={tour ? () => openTour(tour) : undefined} helpTour={tour ? `${tour}-help` : undefined}>{title}</SectionTitle>
          <div className={`mt-[15px] flex flex-col gap-5 land:grid land:grid-cols-2 land:items-stretch land:gap-4${tablet ? tabletGrid : ''}`}>
            {items.map((item) => renderItem(item, tablet))}
          </div>
        </section>
      </div>

      {/* ======== 桌機（lg:）：2026-12 首頁 Banner／卡片改版——上方導覽列＋主打 Banner
          （輪播「尋找」「拾獲」兩張）＋雙卡片（尋找遺失物／登錄拾獲物合併顯示在同一頁，
          不管是從 / 還是 /found 進來畫面都一樣） ======== */}
      <div className="hidden lg:flex lg:w-full lg:flex-col lg:items-center">
        <DesktopTopNav />

        {/* 內容容器：max-width 1094（content-box，所以左右 padding 24 是另外加的，不是從
            1094 扣掉）＋上 40／下 64。1470 寬視窗下算出來內容區左緣離視窗左邊剛好 188px，
            對齊導覽列 logo「DiuLa!」的「a」右緣（見 DesktopTopNav.jsx 的 188px 計算）。 */}
        <div className="mx-auto box-content w-full max-w-[1094px] px-6 pt-10 pb-16">
          <DesktopHeroBanner heroes={[FIND_HERO, FOUND_HERO]} />

          <div className="cards-grid">
            <div id="desktop-find-card" className="flex scroll-mt-24 flex-col items-start gap-10 rounded-[48px] border border-black bg-paper p-16 box-border">
              <div className="flex items-center gap-3">
                <img src={asset('/icons/search.png')} alt="" className="h-8 w-8 object-contain" />
                <h2 className="m-0 text-[24px] font-bold leading-[30px] text-brown">尋找遺失物</h2>
              </div>
              <div className="flex w-full flex-col gap-[25px]">
                {FIND_ITEMS.map((item) => renderItem(item))}
              </div>
            </div>

            <div id="desktop-register-card" className="flex scroll-mt-24 flex-col items-start gap-10 rounded-[48px] border border-black bg-paper p-16 box-border">
              <div className="flex items-center gap-3">
                <img src={asset('/icons/hand.png')} alt="" className="h-8 w-8 object-contain" />
                <h2 className="m-0 text-[24px] font-bold leading-[30px] text-brown">登錄拾獲物</h2>
              </div>
              <div className="flex w-full flex-col gap-[25px]">
                {REGISTER_ITEMS.map((item) => renderItem(item))}
              </div>
            </div>
          </div>
        </div>

        <DesktopFooter />
      </div>

      {offlineNotice && (
        <WireDialog height={230} onClose={() => setOfflineNotice('')} label="需要網路">
          <DialogTitle top={62} width={246}>需要網路</DialogTitle>
          <div className="absolute left-1/2 top-[94px] w-[246px] -translate-x-1/2 text-center text-sm font-normal leading-5">
            「{offlineNotice}」需要連上網路，<br />請連線後再使用
          </div>
          <DialogButton left={60} top={146} width={180} tone="blue" onClick={() => setOfflineNotice('')}>確認</DialogButton>
        </WireDialog>
      )}
    </div>
    </>
  )
}
