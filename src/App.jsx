import { Routes, Route, Outlet, Navigate } from 'react-router-dom'
import AppLayout from './layouts/AppLayout'
import RequireAuth from './components/RequireAuth'
import LoginPage from './pages/LoginPage'
import HomePage from './pages/HomePage'
import FoundHomePage from './pages/FoundHomePage'
import ProfilePage from './pages/ProfilePage'
import RegisterIdPage from './pages/RegisterIdPage'
import RegisterOtherPage from './pages/RegisterOtherPage'
import RegisterAnalyzingPage from './pages/RegisterAnalyzingPage'
import RegisterConfirmPage from './pages/RegisterConfirmPage'
import RegisterSuccessPage from './pages/RegisterSuccessPage'
import ThreadsSearchPage from './pages/ThreadsSearchPage'
import ThreadsPostDetail from './pages/ThreadsPostDetail'
import CrossSearchPage from './pages/CrossSearchPage'
import AiAnalyzingPage from './pages/AiAnalyzingPage'
import ConfirmTagsPage from './pages/ConfirmTagsPage'
import ResultsPage from './pages/ResultsPage'
import ResultDetailPage from './pages/ResultDetailPage'
import RecentFoundPage from './pages/RecentFoundPage'
import SosPostPage from './pages/SosPostPage'
import SubscribePage from './pages/SubscribePage'
import MyLostPage from './pages/MyLostPage'
import MyLostDetailPage from './pages/MyLostDetailPage'
import MyFoundPage from './pages/MyFoundPage'
import MyFoundDetailPage from './pages/MyFoundDetailPage'
import TermsPage from './pages/TermsPage'
import PrivacyPage from './pages/PrivacyPage'
import FaqPage from './pages/FaqPage'
import MetroAttributionPage from './pages/MetroAttributionPage'
import AdminSosPage from './pages/AdminSosPage'
import AdminIdCardsPage from './pages/AdminIdCardsPage'
import OfflineBanner from './components/OfflineBanner'
import StatusBarColor from './components/StatusBarColor'
import ScrollToTop from './components/ScrollToTop'
import SwUpdater from './components/SwUpdater'

export default function App() {
  return (
    <>
      <StatusBarColor />
      <ScrollToTop />
      <SwUpdater />
      <OfflineBanner />
      <Routes>
        {/* 登入頁本身不能被擋，否則會變成無窮迴圈 */}
        <Route path="/login" element={<LoginPage />} />
        {/* 條款要在登入前就看得到（登入時的同意彈窗會連過來） */}
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/attribution/metro" element={<MetroAttributionPage />} />

        {/* 2026-09-04 定案：一打開網頁就強制登入，未登入一律導去 /login，
            所以下面全部包在 RequireAuth 底下，不是只有寫入動作的地方才判斷。 */}
        <Route element={<RequireAuth><Outlet /></RequireAuth>}>
          {/* 有底部 TabBar 的主頁面。2026-11：底部導覽從「首頁／個人」2 分頁
              改成「拾獲／尋找／個人」3 分頁，原本合併版首頁拆成 HomePage（尋找，'/'）
              與 FoundHomePage（拾獲，'/found'）兩頁，見 components/HomeTabPage.jsx。 */}
          <Route element={<AppLayout />}>
            <Route path="/found" element={<FoundHomePage />} />
            <Route path="/" element={<HomePage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* 首頁按鈕的目的地 —— 尚未做的先用 placeholder */}
          <Route path="/search" element={<CrossSearchPage />} />
          <Route path="/search/analyzing" element={<AiAnalyzingPage />} />
          <Route path="/search/confirm" element={<ConfirmTagsPage />} />
          <Route path="/search/subscribe" element={<SubscribePage />} />
          {/* 比對結果頁、結果詳情頁、Threads 協尋文頁不放底部 TabBar：容易誤觸離開。
              結果頁改用右上角「回首頁」＋確認彈窗；詳情頁、協尋文頁用返回鍵回結果頁 */}
          <Route path="/search/results" element={<ResultsPage />} />
          <Route path="/search/results/:id" element={<ResultDetailPage />} />
          {/* 尋找頁「近2日遺失物快速看」按鈕的目的地（2026-11）：全站最近拾獲物瀏覽，
              不是個人化比對，不放 TabBar，跟結果詳情頁共用 /search/results/:id。 */}
          <Route path="/recent-found" element={<RecentFoundPage />} />
          <Route path="/search/sos" element={<SosPostPage />} />
          {/* Threads 尋找遺失物（列表／貼文詳情）也不放 TabBar：TabBar 只留首頁、我的兩個主頁面 */}
          <Route path="/search/threads" element={<ThreadsSearchPage />} />
          <Route path="/search/threads/:id" element={<ThreadsPostDetail />} />

          {/* 個人頁的目的地 —— 待做 */}
          <Route path="/my/lost" element={<MyLostPage />} />
          <Route path="/my/lost/:id" element={<MyLostDetailPage />} />
          <Route path="/my/found" element={<MyFoundPage />} />
          <Route path="/my/found/:id" element={<MyFoundDetailPage />} />
          <Route path="/register/id" element={<RegisterIdPage />} />
          <Route path="/register/analyzing" element={<RegisterAnalyzingPage />} />
          <Route path="/register/confirm" element={<RegisterConfirmPage />} />
          <Route path="/register/success" element={<RegisterSuccessPage />} />
          <Route path="/register/other" element={<RegisterOtherPage />} />
          {/* 個人頁底部「FAQ」連結的目的地；使用教學也從這裡重看 */}
          <Route path="/faq" element={<FaqPage />} />

          {/* 協尋文人工審核的小後台。權限由後端的 ADMIN_OWNER_IDS 白名單判（非管理者一律 404），
              這裡只要求登入——前端藏路由擋不住任何人，也沒必要。 */}
          <Route path="/admin" element={<AdminSosPage />} />
          <Route path="/admin/id-cards" element={<AdminIdCardsPage />} />
        </Route>

        {/* 打錯或已不存在的網址：導回首頁（未登入會再被 RequireAuth 導去登入頁），不要整片空白 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
