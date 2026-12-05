import { Link } from 'react-router-dom'

// 小後台共用的分頁切換（協尋文審核／證件照片抽查）。放在 DetailHeader 底下。
// 兩邊後端都用同一組 ADMIN_OWNER_IDS 白名單，不是管理者兩頁都進不去（各自回 404）。
const TABS = [
  { to: '/admin', label: '協尋文審核' },
  { to: '/admin/id-cards', label: '證件照片抽查' },
]

export default function AdminNav({ current }) {
  return (
    <div className="flex gap-2 px-5 pt-4">
      {TABS.map((t) => (
        <Link
          key={t.to}
          to={t.to}
          className={`rounded-[50px] border-black px-4 py-1.5 text-xs font-normal text-brown transition
                      ${current === t.to ? 'border-[1.5px] bg-card' : 'border bg-input hover:brightness-[.98]'}`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  )
}
