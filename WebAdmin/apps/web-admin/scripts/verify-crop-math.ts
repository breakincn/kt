import {
  centerCropForAspect,
  containHeight,
  croppableSlots,
  MATCH_VISUAL_SLOTS,
  SEASON_VISUAL_SLOTS,
  slotAspect
} from '../src/components/display-slots'

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error('FAIL: ' + msg)
    process.exitCode = 1
  } else {
    console.log('ok  - ' + msg)
  }
}

const seasonCard = SEASON_VISUAL_SLOTS.find((s) => s.key === 'seasonCard')!
const seasonHero = SEASON_VISUAL_SLOTS.find((s) => s.key === 'seasonHero')!
const matchCover = MATCH_VISUAL_SLOTS.find((s) => s.key === 'matchCover')!
const matchHero = MATCH_VISUAL_SLOTS.find((s) => s.key === 'matchHero')!

console.log('--- 展示位比例与显示方式 ---')
assert(Math.abs(slotAspect(seasonCard) - 220 / 168) < 1e-9, '赛季卡片比例 = 220/168')
assert(slotAspect(matchCover) === 1, '赛事封面比例 = 1（正方形）')
assert(seasonCard.fit === 'cover' && matchCover.fit === 'cover', '卡片/封面仍是 cover（会裁切）')
assert(seasonHero.fit === 'contain' && matchHero.fit === 'contain', '两个详情横幅已改为 contain（不裁切）')

console.log('\n--- 裁剪入口只保留会裁切的展示位 ---')
assert(croppableSlots(SEASON_VISUAL_SLOTS).length === 1, '赛季只剩卡片可裁剪')
assert(croppableSlots(SEASON_VISUAL_SLOTS)[0].key === 'seasonCard', '赛季可裁剪的是卡片')
assert(croppableSlots(MATCH_VISUAL_SLOTS).length === 1, '赛事只剩封面可裁剪')
assert(croppableSlots(MATCH_VISUAL_SLOTS)[0].key === 'matchCover', '赛事可裁剪的是封面')

console.log('\n--- 居中裁切（模拟小程序卡片 aspectFill）---')
// 用户那张 957x1278 竖图
const W = 957
const H = 1278

const card = centerCropForAspect(W, H, 220 / 168)
assert(card.width === W && card.height === Math.round(W / (220 / 168)), '竖图裁成横向卡片：以宽为准裁上下')
assert(card.x === 0, '左右不裁')
assert(card.y === Math.round((H - card.height) / 2), '上下居中裁')
const lostV = 1 - (card.width * card.height) / (W * H)
console.log(`     竖图在赛季卡片里会丢掉 ${(lostV * 100).toFixed(1)}% 画面`)
assert(lostV > 0.4, '竖图在横向卡片中损失超过 40%（这就是主体被切掉的原因）')

console.log('\n--- 横幅改为 contain 后不再裁切 ---')
const heroHeight = containHeight(seasonHero, W, H)
console.log(`     竖图横幅容器高度 = ${heroHeight}rpx（上限 ${seasonHero.maxHeight}rpx）`)
assert(heroHeight === seasonHero.maxHeight, '竖图横幅触顶到上限，不会撑满整屏')
assert(heroHeight >= seasonHero.height, '横幅高度不低于下限')

const wideHeight = containHeight(seasonHero, 1600, 900)
assert(wideHeight === Math.round((702 * 900) / 1600), '横图横幅按比例自适应高度')
assert(wideHeight >= seasonHero.height, '横图高度也不低于下限（标题有位置）')

const flatHeight = containHeight(seasonHero, 3000, 300)
assert(flatHeight === seasonHero.height, '极扁的图被下限兜住，标题仍可读')

console.log('\n--- 卡片裁剪后横幅完整显示（不再二次裁切）---')
// 运营按赛季卡片比例裁剪后，上传的图比例已是 220:168
const afterCrop = { width: 957, height: Math.round(957 / (220 / 168)) }
const heroAfterCrop = containHeight(seasonHero, afterCrop.width, afterCrop.height)
console.log(`     卡片比例的图在横幅里高度 = ${heroAfterCrop}rpx，完整显示无裁切`)
assert(
  heroAfterCrop === Math.round((702 * afterCrop.height) / afterCrop.width),
  '横幅高度按图片比例自适应，图片完整显示'
)
assert(heroAfterCrop <= seasonHero.maxHeight!, '卡片比例的图不会超过横幅高度上限')

console.log('\n--- 比例一致时不裁切 ---')
const same = centerCropForAspect(440, 336, 220 / 168)
assert(same.x === 0 && same.y === 0, '同比例图片不产生偏移')
assert(same.width === 440 && same.height === 336, '同比例图片完整保留')

import {
  RPX_TO_PX,
  SEASON_VISUAL_RECOMMENDED,
  MATCH_VISUAL_RECOMMENDED,
  evaluateVisualFit,
  slotPx,
  slotPxLabel
} from '../src/components/display-slots'

console.log('\n--- 推荐尺寸（px）与展示位匹配 ---')
{
  const rec = SEASON_VISUAL_RECOMMENDED
  const heroH = containHeight(seasonHero, rec.width, rec.height)
  console.log(`     赛季 ${rec.width}×${rec.height} → 横幅高度 ${heroH}rpx（范围 ${seasonHero.height}~${seasonHero.maxHeight}）`)
  assert(heroH >= seasonHero.height && heroH <= seasonHero.maxHeight!, '赛季推荐尺寸横幅不超上下限、无留边')
  const crop = centerCropForAspect(rec.width, rec.height, 220 / 168)
  const lost = 1 - (crop.width * crop.height) / (rec.width * rec.height)
  assert(lost < 0.02, `赛季推荐尺寸在列表卡片几乎不裁切（损失 ${(lost * 100).toFixed(2)}%）`)
  const px = slotPx(seasonCard)
  assert(px.width === Math.round(220 * RPX_TO_PX) && px.height === Math.round(168 * RPX_TO_PX), '赛季卡片 px = 330×252')
  assert(rec.width >= px.width && rec.height >= px.height, '推荐尺寸不低于展示位像素')
}
{
  const rec = MATCH_VISUAL_RECOMMENDED
  const heroH = containHeight(matchHero, rec.width, rec.height)
  console.log(`     赛事 ${rec.width}×${rec.height} → 横幅高度 ${heroH}rpx（范围 ${matchHero.height}~${matchHero.maxHeight}）`)
  assert(heroH >= matchHero.height && heroH <= matchHero.maxHeight!, '赛事推荐尺寸横幅不超上下限、无留边')
  const crop = centerCropForAspect(rec.width, rec.height, 1)
  const lost = 1 - (crop.width * crop.height) / (rec.width * rec.height)
  assert(Math.abs(lost - 0.25) < 0.01, `赛事推荐尺寸在方形封面裁掉约 25%（实际 ${(lost * 100).toFixed(1)}%）`)
  const px = slotPx(matchCover)
  assert(px.width === Math.round(152 * RPX_TO_PX) && px.height === Math.round(152 * RPX_TO_PX), '赛事封面 px = 228×228')
}
console.log('     ' + slotPxLabel(seasonHero))

console.log('\n--- 上传尺寸提示（按图片真实像素） ---')
{
  const ok = evaluateVisualFit(1200, 916, SEASON_VISUAL_SLOTS, SEASON_VISUAL_RECOMMENDED)
  assert(ok.length === 1 && ok[0].tone === 'success', '赛季 1200×916 提示符合推荐')
  const vertical = evaluateVisualFit(957, 1278, SEASON_VISUAL_SLOTS, SEASON_VISUAL_RECOMMENDED)
  console.log('     ' + vertical.map((h) => h.text).join(' | '))
  assert(vertical.some((h) => h.tone === 'warning' && h.text.includes('裁掉')), '竖图提示卡片会裁切')
  assert(vertical.some((h) => h.tone === 'warning' && h.text.includes('留深色边')), '竖图提示横幅会留边')
  const small = evaluateVisualFit(400, 300, SEASON_VISUAL_SLOTS, SEASON_VISUAL_RECOMMENDED)
  assert(small.some((h) => h.text.includes('小于最小尺寸')), '小图提示低于最小尺寸')
  const squareMatch = evaluateVisualFit(1080, 1080, MATCH_VISUAL_SLOTS, MATCH_VISUAL_RECOMMENDED)
  console.log('     ' + squareMatch.map((h) => h.text).join(' | '))
  assert(squareMatch.some((h) => h.text.includes('左右留深色边')), '赛事 1:1 图提示横幅留边')
}
