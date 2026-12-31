/**
 * 小程序端各展示位的实际显示方式（来自 Miniprogram 的 wxss / wxml，单位 rpx）。
 *
 * 关键事实：
 * 1. 小程序端只展示 visual（宣传图），从不展示 logo；
 * 2. 同一张 visual 会被多个展示位复用，但显示方式分两种：
 *    - cover（aspectFill）：等比缩放后居中裁切，会丢画面 —— 列表卡片/封面属于这种；
 *    - contain（aspectFit）：整张图完整显示，容器高度按图片比例自适应并限制上下限，
 *      永远不裁切 —— 详情页横幅属于这种。
 * 所以「裁剪」只对 cover 展示位有意义；contain 展示位只需要保证图片别太极端。
 */
export type SlotFit = 'cover' | 'contain'

export type DisplaySlot = {
  key: string
  label: string
  /** 小程序端实际渲染宽度（rpx） */
  width: number
  /**
   * 固定渲染高度（rpx）。仅 cover 展示位有固定高度；
   * contain 展示位高度自适应，这里给的是高度下限。
   */
  height: number
  /** 在哪些页面出现 */
  where: string
  /** 显示方式：cover 会裁切，contain 完整显示 */
  fit: SlotFit
  /** contain 展示位的高度上限（rpx），超出时图片等比缩小居中、四周留深色底 */
  maxHeight?: number
}

/** 横幅宽度：页面 750rpx 减去 .hero 左右各 24rpx 外边距 */
const HERO_WIDTH = 702
/** 横幅高度下限：太扁的横图也要给标题留位置 */
const HERO_MIN_HEIGHT = 240
/** 横幅高度上限：太高的竖图不能占满整屏 */
const HERO_MAX_HEIGHT = 560

/** 赛季宣传图 visual 的展示位 */
export const SEASON_VISUAL_SLOTS: DisplaySlot[] = [
  {
    key: 'seasonCard',
    label: '赛季列表卡片',
    width: 220,
    height: 168,
    where: '赛季列表页',
    fit: 'cover'
  },
  {
    key: 'seasonHero',
    label: '赛季详情横幅',
    width: HERO_WIDTH,
    height: HERO_MIN_HEIGHT,
    maxHeight: HERO_MAX_HEIGHT,
    where: '赛季详情页顶部',
    fit: 'contain'
  }
]

/** 赛事宣传图 visual 的展示位 */
export const MATCH_VISUAL_SLOTS: DisplaySlot[] = [
  {
    key: 'matchCover',
    label: '赛事列表封面',
    width: 152,
    height: 152,
    where: '赛事列表页 / 赛季详情页',
    fit: 'cover'
  },
  {
    key: 'matchHero',
    label: '赛事详情横幅',
    width: HERO_WIDTH,
    height: HERO_MIN_HEIGHT,
    maxHeight: HERO_MAX_HEIGHT,
    where: '赛事详情页顶部',
    fit: 'contain'
  }
]

/** 宽高比，裁剪框用它锁定比例（只对 cover 展示位有意义） */
export function slotAspect(slot: DisplaySlot): number {
  return slot.width / slot.height
}

/** 只有 cover 展示位需要裁剪，contain 展示位本身就不裁切 */
export function croppableSlots(slots: DisplaySlot[]): DisplaySlot[] {
  return slots.filter((slot) => slot.fit === 'cover')
}

/**
 * contain 展示位的实际容器高度（rpx）：按图片比例铺满宽度，再限制在上下限之间。
 * 与 Miniprogram/utils/hero.js 的 computeHeroHeight 保持一致。
 */
export function containHeight(
  slot: DisplaySlot,
  naturalWidth: number,
  naturalHeight: number
): number {
  if (!naturalWidth || !naturalHeight) return slot.height
  const fullWidthHeight = Math.round((slot.width * naturalHeight) / naturalWidth)
  const max = slot.maxHeight ?? slot.height
  return Math.min(max, Math.max(slot.height, fullWidthHeight))
}

/**
 * 按展示位比例从原图中心裁出最大区域（等价于小程序 aspectFill 的效果）。
 * 用于在裁剪前预览「不裁剪会是什么样」，让运营直观看到问题。
 */
export function centerCropForAspect(
  naturalWidth: number,
  naturalHeight: number,
  aspect: number
): { x: number; y: number; width: number; height: number } {
  const srcAspect = naturalWidth / naturalHeight
  if (srcAspect > aspect) {
    // 原图更宽：以高度为准，裁掉左右
    const height = naturalHeight
    const width = Math.round(height * aspect)
    return { x: Math.round((naturalWidth - width) / 2), y: 0, width, height }
  }
  // 原图更高：以宽度为准，裁掉上下
  const width = naturalWidth
  const height = Math.round(width / aspect)
  return { x: 0, y: Math.round((naturalHeight - height) / 2), width, height }
}
