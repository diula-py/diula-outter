import { asset } from './asset'
import { ClockIcon, RefreshIcon, PeopleIcon, ShieldCheckIcon, BuildingIcon } from '../components/icons'

// 「尋找」手機版插圖 hero：HomePage.jsx 用它當 hero，桌機版合併頁（HomeTabPage.jsx
// 的 lg: 區塊）的輪播也用同一份，兩邊視覺要一模一樣。
export const FIND_HERO = {
  bg: 'rgba(252, 230, 183, 0.6)', // 設計稿：黃底
  image: { src: asset('/icons/illustration-search.svg'), size: 145, right: 11.5, textRight: 192 }, // 放大鏡插圖（動畫：CSS keyframes 寫在 SVG 裡，要用 <img> 載入才會動）
  content: (
    <>
      <p className="absolute left-[24.5px] top-[26px] w-[156px] text-2xl font-bold leading-[26px]">東西不見了<br />別擔心</p>
      <img src={asset('/icons/diula-logo-cropped.png')} alt="DiuLa!" className="absolute left-[24.5px] top-[97px] h-5" />
      <p className="absolute left-[24.5px] top-[124px] text-sm font-normal leading-5">是你與失物重逢的捷徑</p>
      <p className="absolute left-[24.5px] top-[143px] text-xs font-normal leading-5">省時省力｜自動尋找｜擴大協尋</p>
    </>
  ),
  // 平板版（tab:）插圖卡片：2026-12 iPad Pro 11" 設計稿 Rectangle 111（719×390、灰底無框，
  // 使用者定案照設計稿）。插圖沿用手機版會動的放大鏡 SVG，298×298 放左邊；文字改靠右對齊，
  // 位置照設計稿換算成「離卡片上緣／右緣」：標題、副標右緣離卡片 40，logo、標語離 34。
  tablet: {
    bg: 'rgba(244, 244, 244, 0.6)',
    image: { size: 298, left: 30, top: 46 },
    // 按鈕區：三顆 230×142 卡片橫排（間距 14.5），標題文字到按鈕 34
    cards: 'three',
    content: (
      <>
        <p className="absolute right-[40px] top-[46px] text-right text-[48px] font-bold leading-[50px]">東西不見了<br />別擔心</p>
        <img src={asset('/icons/diula-logo-cropped.png')} alt="DiuLa!" className="absolute right-[34px] top-[202px] h-10" />
        <p className="absolute right-[40px] top-[262px] text-right text-2xl font-normal leading-5">是你與失物重逢的捷徑</p>
        <p className="absolute right-[34px] top-[303px] text-right text-xl font-normal leading-5">省時省力｜自動尋找｜擴大協尋</p>
      </>
    ),
  },
  // 桌機版輪播用：跟手機版一樣的插圖／文案，但排版換成大尺寸的 flex（原本手機版
  // content 是絕對定位、照 350×190 的小卡片調的，放大會整組擠在左上角，要另外排）。
  desktop: {
    title: ['東西不見了', '別擔心'],
    logo: asset('/icons/diula-logo-cropped.png'),
    subtitle: '是你與失物重逢的捷徑',
    // 2026-12 桌機版 Banner 改版：底色、特色標籤（取代原本 tagline 純文字）、插圖尺寸
    // 都是新規格，跟手機版的 bg／tagline 分開存，不要互相影響。
    bg: '#FCECCE',
    tagsLayout: 'row',
    tagStyle: { bg: '#FFF8EA', border: '#E6D2AA' },
    tags: [
      { Icon: ClockIcon, label: '省時省力' },
      { Icon: RefreshIcon, label: '自動尋找' },
      { Icon: PeopleIcon, label: '擴大協尋' },
    ],
    illustration: { width: 330 },
    dotLabel: '尋找遺失物',
  },
}

// 「拾獲」手機版插圖 hero：FoundHomePage.jsx 用它當 hero，桌機版合併頁的輪播也用同一份。
export const FOUND_HERO = {
  bg: '#EAE9D5', // 設計稿：綠底
  image: { src: asset('/icons/illustration-found.svg'), size: 170, right: 3.5, textRight: 176.5 }, // 拿證件的小人（動畫：CSS keyframes 寫在 SVG 裡，要用 <img> 載入才會動；直式圖，在正方形框內 object-contain 置中）
  // 直式圖在 170 方框裡實際只佔中間約 123 寬，框左邊約 24px 是透明的，所以 textRight 設到 176.5（350−170−3.5）讓 350 寬卡片能放滿 170，文字也不會被壓到
  content: (
    <>
      <p className="absolute left-[24.5px] top-[26px] w-[170px] text-2xl font-bold leading-[26px]">拾獲物品<br />輕鬆快速登錄</p>
      <p className="absolute left-[24.5px] top-[85px] text-sm font-normal leading-5">做好事，也將收穫好事！</p>
      <p className="absolute left-[24.5px] top-[129px] text-xs font-normal leading-4">證件個資打碼，保護失主隱私<br />登錄物品後送交鄰近機關單位</p>
    </>
  ),
  // 平板版（tab:）插圖卡片：2026-12 iPad Pro 11" 設計稿「拾獲」頁 Rectangle 111，外框同尋找頁
  // （719×390、灰底無框）。插圖用手機版會動的 SVG（使用者定案，不換設計稿的 小人.png），
  // 照設計稿左右翻轉、308 方框放左邊；文字全部靠右、離卡片右緣 40，沒有 logo。
  tablet: {
    bg: 'rgba(244, 244, 244, 0.6)',
    image: { size: 308, left: 30, top: 42, flip: true },
    // 按鈕區：兩顆 330×160 卡片橫排（間距 60），標題文字到按鈕 25
    cards: 'two',
    content: (
      <>
        <p className="absolute right-[40px] top-[46px] text-right text-[48px] font-bold leading-[50px]">拾獲物品<br />輕鬆快速登錄</p>
        <p className="absolute right-[40px] top-[169px] text-right text-2xl font-normal leading-5">做好事，也將收穫好事！</p>
        <p className="absolute right-[40px] top-[270px] text-right text-xl font-normal leading-[30px]">證件個資打碼，保護失主隱私<br />登錄物品後送交鄰近機關單位</p>
      </>
    ),
  },
  desktop: {
    title: ['拾獲物品', '輕鬆快速登錄'],
    subtitle: '做好事，也將收穫好事！',
    bg: '#EAE9D7',
    tagsLayout: 'column',
    tagStyle: { bg: '#F7F6EC', border: '#D4D1BA' },
    tags: [
      { Icon: ShieldCheckIcon, label: '證件個資打碼，保護失主隱私' },
      { Icon: BuildingIcon, label: '登錄物品後送交鄰近機關單位' },
    ],
    illustration: { height: 312 },
    dotLabel: '登錄拾獲物',
  },
}
