// 協尋文審核狀態的回寫（審核中 → 已發文／已比對），以及管理員下架的回寫（已發文 → 已刪文）。
//
// 為什麼要在前端做：核准／退件是管理者在小後台（/admin）按的，按下去的是 Flask，
// 而「我的遺失物」那筆資料在 diula--test 專案——Render 上的 Flask 只掛了 comparison
// 的金鑰，改不到它（同 /subscriptions 的限制）。所以由前端進詳情頁時問一次後端，
// 自己把狀態補上。問不到（離線、後端在睡、404）就維持原狀，下次再問。
import { fetchSosStatus } from './api'
import { updateMyItem } from './items'
import { LOST_STATUS } from '../data/itemStatus'

// 後端回這兩種代表貼文還在（或還在審），其他狀態值＝貼文已不在 Threads 上（管理員下架）。
// 下架後後端實際回的字串我們這邊看不到程式碼，所以用「不是這兩種」判斷，不寫死某個字。
const LIVE_SOS_STATUSES = ['posted', 'pending']

// 回傳要套用到畫面上的欄位（已經一併寫進 Firestore），沒變化就回 null。
export async function syncSosReview(item) {
  if (!item?.id) return null
  if (item.status === LOST_STATUS.REVIEWING) return syncReviewing(item)
  // 只查走 DiuLa! 官方帳號發的文（有 thread_post_id）；舊資料沒有這欄就不查
  if (item.status === LOST_STATUS.POSTED && item.thread_post_id) return syncTakedown(item)
  return null
}

// 已發文的協尋文被管理員在小後台下架 → 改成已刪文、清掉連結。
// 查不到（404：送審機制以前發的文後端沒有紀錄）、連不上、後端在睡，都維持原狀。
async function syncTakedown(item) {
  let res
  try {
    res = await fetchSosStatus({ lostId: item.id })
  } catch {
    return null
  }
  if (!res?.status || LIVE_SOS_STATUSES.includes(res.status)) return null

  const patch = { status: LOST_STATUS.DELETED, thread_post_url: '', thread_post_id: '' }
  await updateMyItem('lost', item.id, patch).catch(() => {})
  return patch
}

async function syncReviewing(item) {
  let res
  try {
    res = await fetchSosStatus({ lostId: item.id, reviewId: item.sos_review_id })
  } catch {
    return null   // 還在審、查不到、連不上——都不是要處理的狀況，保持「審核中」
  }

  let patch = null
  if (res.status === 'posted' && res.post_id) {
    patch = {
      status: LOST_STATUS.POSTED,
      thread_post_id: res.post_id,
      thread_post_url: res.permalink || '',
      sos_review_id: null,
    }
  } else if (res.status === 'rejected') {
    // 退回「已比對」；原因留著給詳情頁顯示。
    patch = {
      status: LOST_STATUS.SEARCHING,
      sos_review_reason: res.reason || '',
      sos_review_id: null,
    }
  }
  if (!patch) return null

  await updateMyItem('lost', item.id, patch).catch(() => {})
  return patch
}
