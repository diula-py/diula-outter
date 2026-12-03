// 比對結果「強相關」判斷（2026-12-03 使用者要求）：同一種物品＋同一個行政區／捷運路線的那筆，
// 卡片底色從灰（#F5F5F5）改成米色 #F3F0E1（bg-card），其他維持灰色。
//
// - 同一種物品：後端 /match 回的 breakdown.category === 1（分類完全相同；上下層／同父兄弟分數較低，不算）。
// - 同一個行政區：拾獲物的 district 跟使用者填的遺失行政區一樣。
// - 同一條捷運路線：北捷失物多半只記路線、沒有行政區，所以看「這條線有沒有經過使用者填的行政區」。
//   使用者這邊只填縣市＋行政區，沒有填路線，只能用這張表推。
//
// ⚠ DISTRICT_LINES 是從後端 saamiin/Diula 的 matcher.py 抄過來的（同名常數），後端改了這裡要跟著改。

const DISTRICT_LINES = {
  // 台北市
  中正區: ['板南線', '淡水信義線', '松山新店線', '中和新蘆線'],
  大同區: ['淡水信義線', '中和新蘆線', '松山新店線'],
  中山區: ['淡水信義線', '松山新店線', '中和新蘆線', '文湖線'],
  松山區: ['松山新店線', '文湖線'],
  大安區: ['板南線', '淡水信義線', '文湖線', '中和新蘆線'],
  信義區: ['板南線', '淡水信義線'],
  內湖區: ['文湖線'],
  南港區: ['板南線', '文湖線'],
  文山區: ['松山新店線', '文湖線'],
  士林區: ['淡水信義線'],
  北投區: ['淡水信義線'],
  萬華區: ['板南線', '松山新店線'],
  // 新北市（主要）
  板橋區: ['板南線', '環狀線'],
  中和區: ['中和新蘆線', '環狀線'],
  永和區: ['中和新蘆線'],
  新店區: ['松山新店線', '環狀線'],
  三重區: ['中和新蘆線'],
  蘆洲區: ['中和新蘆線'],
  土城區: ['板南線'],
  新莊區: ['中和新蘆線', '環狀線'],
  淡水區: ['淡水信義線'],
}

// query.place 是 ConfirmTagsPage 組的「縣市 行政區」字串（例：'新北市 板橋區'）
export function queryDistrict(query) {
  const parts = String(query?.place || '').trim().split(/\s+/)
  return parts.length >= 2 ? parts[1] : ''
}

export function isStrongMatch(r, district) {
  if (!district || r?.breakdown?.category !== 1) return false
  const it = r.item || {}
  if (it.district && it.district === district) return true
  const line = it.line || (it.source === 'metro' ? it.station : '')
  return Boolean(line && (DISTRICT_LINES[district] || []).includes(line))
}
