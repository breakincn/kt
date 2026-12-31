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
