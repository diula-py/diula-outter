// 證件照片抽查的小後台（/admin/id-cards）。
//
// 為什麼要有這頁：身分證／健保卡是唯一「打碼後才上傳」的證件照（見
// RegisterIdPage／MaskingModal），後端的 regions 驗證只能擋「完全沒打碼」，
// 擋不了「打碼位置亂放」或「照片根本跟證件無關」——這種只有肉眼看得出來。
//
// 看了之後可以刪：刪的只是這個 collection（diula_id_card）裡的審核用副本——
// 證件類拾獲物登錄完成後，前端會另外把同一張照片連同品名/標籤寫進 Firestore
// 的 found_items（使用者「我的拾獲物」看到的正式資料），這頁的刪除不會動到它，
// 要整筆處理掉還是得去 Firestore 主控台（見下面刪除按鈕旁的提示文字）。
// 授權跟 AdminSosPage 一樣沿用登入 + ADMIN_OWNER_IDS 白名單，不是管理者回 404。
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DetailHeader } from '../components/DetailKit'
import AdminNav from '../components/AdminNav'
import { adminDeleteIdCard, adminIdCardImageBlobUrl, adminIdCardsQueue } from '../lib/api'
import { friendlyError } from '../lib/errors'
import { LoadingInline } from '../components/LoadingScreen'

const DOC_TYPE_LABEL = {
  national_id: '身分證', health_card: '健保卡', student_id: '學生證', other: '其他',
}

function fmtTime(ms) {
  if (!ms) return ''
  return new Date(ms).toLocaleString('zh-TW', { hour12: false }).replace(/\//g, '-')
}

// 照片不預先全部載入——列表可能有上百筆，每筆都要帶登入憑證另外 fetch 一次，
// 先看文字欄位（證件別／打碼方式／上傳者）就夠篩掉大部分，可疑的才點開看照片。
function PhotoReveal({ id }) {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  async function reveal() {
    setLoading(true)
    setError('')
    try {
      setUrl(await adminIdCardImageBlobUrl(id))
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setLoading(false)
    }
  }

  if (url) {
    return <img src={url} alt="打碼後證件照" className="max-h-[260px] w-full rounded-[10px] object-contain" />
  }
  return (
    <div>
      <button type="button" onClick={reveal} disabled={loading}
        className="rounded-[50px] border border-black bg-white px-5 py-2 text-xs font-normal text-brown disabled:opacity-50">
        {loading ? '載入中…' : '顯示照片'}
      </button>
      {error && <p className="mt-1 text-xs text-error">{error}</p>}
    </div>
  )
}

export default function AdminIdCardsPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState(null) // null = 載入中
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = async () => {
    setItems(null)
    setError('')
    try {
      setItems(await adminIdCardsQueue())
    } catch (e) {
      setError(e.status === 404 ? '這個帳號沒有審核權限' : friendlyError(e))
      setItems([])
    }
  }

  useEffect(() => { load() }, [])

  async function del(it) {
    const label = DOC_TYPE_LABEL[it.docType] || it.docType || '這筆'
    if (!window.confirm(`確定要刪除這筆「${label}」資料？只會刪這裡的審核副本，無法復原。`)) return
    setBusyId(it.id)
    setError('')
    try {
      await adminDeleteIdCard(it.id)
      setItems((prev) => prev.filter((x) => x.id !== it.id))
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="mx-auto min-h-[calc(100dvh-var(--top-inset))] w-full max-w-[720px] bg-paper pb-[calc(24px+env(safe-area-inset-bottom))]">
      <DetailHeader title="證件照片抽查" onBack={() => navigate('/')} />
      <AdminNav current="/admin/id-cards" />

      <div className="flex gap-2 px-5 pt-4">
        <p className="self-center text-xs text-brown opacity-70">
          最近 {items?.length ?? ''} 筆上傳（不分使用者），照片要點開才載入
        </p>
        <button type="button" onClick={load}
          className="ml-auto rounded-[50px] border border-black bg-card px-4 py-1.5 text-xs font-normal text-brown transition hover:brightness-[.98]">
          重新整理
        </button>
      </div>

      {error && <p className="px-5 pt-3 text-sm text-error">{error}</p>}

      <div className="flex flex-col gap-4 px-5 pt-4">
        {items === null && <LoadingInline />}
        {items?.length === 0 && !error && <p className="text-xs text-brown opacity-70">沒有資料</p>}

        {items?.map((it) => (
          <div key={it.id} className="flex flex-col gap-3 rounded-[10px] bg-card p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-brown">
              <span className="rounded-[6px] bg-blue px-2 py-0.5 font-medium">
                {DOC_TYPE_LABEL[it.docType] || it.docType || '（未知證件別）'}
              </span>
              <span className="rounded-[6px] bg-input px-2 py-0.5">
                {it.maskMode === 'manual' ? '手動打碼' : '自動打碼'}・{it.maskRegionCount ?? 0} 區
              </span>
              <span className="ml-auto opacity-60">{fmtTime(it.createdAt)}</span>
            </div>

            <PhotoReveal id={it.id} />

            {(it.location || it.dropLocation || it.remark) && (
              <p className="text-xs leading-normal text-brown opacity-80">
                {it.location && <>拾獲地點：{it.location}　</>}
                {it.dropLocation && <>送往：{it.dropLocation}　</>}
                {it.remark && <>備註：{it.remark}</>}
              </p>
            )}

            <p className="text-[11px] text-brown opacity-60">上傳者：{it.ownerId}</p>

            <div className="flex items-center gap-2">
              <button type="button" disabled={busyId === it.id} onClick={() => del(it)}
                className="rounded-[50px] border border-black bg-white px-5 py-2 text-xs font-normal text-error disabled:opacity-50">
                {busyId === it.id ? '刪除中…' : '刪除'}
              </button>
              <span className="text-[11px] text-brown opacity-50">只刪這裡的審核副本，不會動「我的拾獲物」</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
