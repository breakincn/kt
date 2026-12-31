import { centerCropForAspect, MATCH_VISUAL_SLOTS, SEASON_VISUAL_SLOTS, slotAspect } from '../src/components/display-slots'

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error('FAIL: ' + msg)
    process.exitCode = 1
  } else {
    console.log('ok  - ' + msg)
  }
}

console.log('--- 展示位比例 ---')
assert(Math.abs(slotAspect(SEASON_VISUAL_SLOTS[0]) - 220 / 168) < 1e-9, '赛季卡片比例 = 220/168')
assert(slotAspect(MATCH_VISUAL_SLOTS[0]) === 1, '赛事封面比例 = 1（正方形）')
assert(Math.abs(slotAspect(SEASON_VISUAL_SLOTS[1]) - 750 / 240) < 1e-9, '详情横幅比例 = 750/240')

console.log('\n--- 居中裁切（模拟小程序 aspectFill）---')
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

const hero = centerCropForAspect(W, H, 750 / 240)
assert(hero.width === W, '横幅以宽为准')
const lostHero = 1 - (hero.width * hero.height) / (W * H)
console.log(`     竖图在详情横幅里会丢掉 ${(lostHero * 100).toFixed(1)}% 画面`)

console.log('\n--- 横图裁成竖向展示位 ---')
const wide = centerCropForAspect(1600, 900, 1)
assert(wide.height === 900 && wide.width === 900, '横图裁正方形：以高为准裁左右')
assert(wide.x === 350 && wide.y === 0, '左右居中、上下不裁')

console.log('\n--- 比例一致时不裁切 ---')
const same = centerCropForAspect(440, 336, 220 / 168)
assert(same.x === 0 && same.y === 0, '同比例图片不产生偏移')
assert(same.width === 440 && same.height === 336, '同比例图片完整保留')

console.log('\n--- 两步裁切：先按卡片裁，再被横幅二次裁切 ---')
// 运营按赛季卡片比例裁剪后，上传的图比例已是 220:168
const afterCrop = { width: 957, height: Math.round(957 / (220 / 168)) }
const step2 = centerCropForAspect(afterCrop.width, afterCrop.height, 750 / 240)
const kept2 = (step2.width * step2.height) / (afterCrop.width * afterCrop.height)
console.log(`     卡片比例的图在横幅里只剩 ${(kept2 * 100).toFixed(1)}%`)
assert(kept2 < 0.6, '按卡片裁剪后，横幅仍会二次裁掉 40% 以上 —— 这是必须告知运营的限制')
