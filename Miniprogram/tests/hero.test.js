const test = require('node:test')
const assert = require('node:assert/strict')

const hero = require('../utils/hero')

test('hero: 竖图触顶到高度上限，不会撑满整屏', () => {
  // 用户那张 957x1278 竖图：铺满 702rpx 宽需要 937rpx 高，必须被上限拦住
  assert.equal(hero.computeHeroHeight(957, 1278), hero.HERO_MAX_HEIGHT_RPX)
})

test('hero: 横图按比例自适应高度', () => {
  assert.equal(hero.computeHeroHeight(1600, 900), Math.round((702 * 900) / 1600))
})

test('hero: 极扁的图被下限兜住，标题仍有位置', () => {
  assert.equal(hero.computeHeroHeight(3000, 300), hero.HERO_MIN_HEIGHT_RPX)
})

test('hero: 尺寸非法时回退到下限，不塌陷', () => {
  assert.equal(hero.computeHeroHeight(0, 0), hero.HERO_MIN_HEIGHT_RPX)
  assert.equal(hero.computeHeroHeight(undefined, undefined), hero.HERO_MIN_HEIGHT_RPX)
  assert.equal(hero.computeHeroHeight(-1, 100), hero.HERO_MIN_HEIGHT_RPX)
  assert.equal(hero.computeHeroHeight('abc', 'def'), hero.HERO_MIN_HEIGHT_RPX)
})

test('hero: 高度始终落在上下限之间', () => {
  const cases = [
    [957, 1278],
    [1600, 900],
    [3000, 300],
    [702, 240],
    [100, 4000]
  ]
  cases.forEach(([w, h]) => {
    const height = hero.computeHeroHeight(w, h)
    assert.ok(height >= hero.HERO_MIN_HEIGHT_RPX, `${w}x${h} 不低于下限`)
    assert.ok(height <= hero.HERO_MAX_HEIGHT_RPX, `${w}x${h} 不超过上限`)
  })
})

test('hero: 从 bindload 事件取原始尺寸', () => {
  assert.equal(hero.heroHeightFromLoadEvent({ detail: { width: 957, height: 1278 } }), hero.HERO_MAX_HEIGHT_RPX)
  assert.equal(hero.heroHeightFromLoadEvent({ detail: { width: 1600, height: 900 } }), Math.round((702 * 900) / 1600))
})

test('hero: 事件缺字段时返回 null，调用方保持当前高度', () => {
  assert.equal(hero.heroHeightFromLoadEvent(null), null)
  assert.equal(hero.heroHeightFromLoadEvent({}), null)
  assert.equal(hero.heroHeightFromLoadEvent({ detail: {} }), null)
  assert.equal(hero.heroHeightFromLoadEvent({ detail: { width: 0, height: 0 } }), null)
})

test('hero: 常量与小程序样式一致', () => {
  // .hero 左右各 24rpx 外边距，页面宽 750rpx
  assert.equal(hero.HERO_WIDTH_RPX, 702)
  assert.equal(hero.HERO_MIN_HEIGHT_RPX, 240)
  assert.equal(hero.HERO_MAX_HEIGHT_RPX, 560)
})
