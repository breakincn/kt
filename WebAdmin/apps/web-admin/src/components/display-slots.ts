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
 * rpx → 物理像素换算基准。
 * 小程序规定 750rpx = 屏幕宽度：主流 3 倍屏 iPhone（1170px 宽）约 1.56px/rpx，
 * 主流安卓 1080px 宽约 1.44px/rpx，这里取 1.5 作为推荐基准。
 */
export const RPX_TO_PX = 1.5

/** 把展示位的 rpx 尺寸换算成物理像素（按 3 倍屏基准） */
export function slotPx(
  slot: DisplaySlot,
  scale: number = RPX_TO_PX
): { width: number; height: number; maxHeight?: number } {
  return {
    width: Math.round(slot.width * scale),
    height: Math.round(slot.height * scale),
    ...(slot.maxHeight ? { maxHeight: Math.round(slot.maxHeight * scale) } : {})
  }
}

/** 一个展示位在 3 倍屏上的像素描述，用于界面展示 */
export function slotPxLabel(slot: DisplaySlot): string {
  const px = slotPx(slot)
  if (slot.fit === 'contain') {
    return `${px.width} px 宽（高 ${px.height}~${px.maxHeight} px 自适应）`
  }
  return `${px.width} × ${px.height} px`
}

/** 上传图片的推荐尺寸（单位 px） */
export type RecommendedSize = {
  /** 推荐上传尺寸 */
  width: number
  height: number
  /** 低于该尺寸在高清屏上会发虚 */
  minWidth: number
  minHeight: number
  /** 比例说明 */
  ratioLabel: string
  /** 为什么推荐这个比例 */
  reason: string
}

/**
 * 赛季宣传图推荐尺寸。
 * 同一张图要同时服务两个展示位：
 * - 列表卡片 220×168rpx（cover，等比居中裁切）
 * - 详情横幅 702rpx 宽（contain，完整显示，高度限制 240~560rpx）
 * 用 220:168 比例可同时满足「卡片不裁切」+「横幅铺满宽度不留边」：
 * 横幅高度 = 702 × 916 / 1200 ≈ 536rpx，落在 240~560 之间。
 */
export const SEASON_VISUAL_RECOMMENDED: RecommendedSize = {
  width: 1200,
  height: 916,
  minWidth: 800,
  minHeight: 611,
  ratioLabel: '220:168（约 1.31:1）',
  reason: '与赛季列表卡片同比例：列表不裁切，详情横幅铺满宽度、上下不留深色边'
}

/**
 * 赛事宣传图推荐尺寸。
 * 赛事两个展示位比例不同，无法同时零损失：
 * - 列表封面 152×152rpx 正方形（cover，会居中裁切）
 * - 详情横幅 702rpx 宽（contain，完整显示）
 * 选 4:3：横幅高度 = 702 × 900 / 1200 ≈ 527rpx，完整显示不留边；
 * 列表封面会裁掉左右各约 12.5%，主体放中间即可。
 */
export const MATCH_VISUAL_RECOMMENDED: RecommendedSize = {
  width: 1200,
  height: 900,
  minWidth: 800,
  minHeight: 600,
  ratioLabel: '4:3（约 1.33:1）',
  reason: '详情横幅完整显示不留边；列表封面是正方形，会居中裁掉左右各约 12.5%，主体请放中间'
}

/** 当前图片相对展示位的适配结论 */
export type FitHint = {
  tone: 'success' | 'warning'
  text: string
}

/**
 * 按图片真实像素判断它在各展示位会怎样显示，让运营上传前就知道结果。
 * 规则与小程序端一致：cover 用 centerCropForAspect，contain 用 containHeight。
 */
export function evaluateVisualFit(
  naturalWidth: number,
  naturalHeight: number,
  slots: DisplaySlot[],
  recommend: RecommendedSize
): FitHint[] {
  const hints: FitHint[] = []
  if (!naturalWidth || !naturalHeight) return hints

  if (naturalWidth < recommend.minWidth || naturalHeight < recommend.minHeight) {
    hints.push({
      tone: 'warning',
      text: `当前 ${naturalWidth} × ${naturalHeight} px，小于最小尺寸 ${recommend.minWidth} × ${recommend.minHeight} px，高清屏上会发虚`
    })
  }

  let clean = true
  for (const slot of slots) {
    if (slot.fit === 'cover') {
      const crop = centerCropForAspect(naturalWidth, naturalHeight, slotAspect(slot))
      const kept = (crop.width * crop.height) / (naturalWidth * naturalHeight)
      const lost = 1 - kept
      if (lost > 0.02) {
        clean = false
        const side = naturalWidth / naturalHeight > slotAspect(slot) ? '左右' : '上下'
        hints.push({
          tone: 'warning',
          text: `${slot.label}会居中裁掉约 ${Math.round(lost * 100)}% 画面（${side}）`
        })
      }
    } else {
      const full = Math.round((slot.width * naturalHeight) / naturalWidth)
      const max = slot.maxHeight ?? slot.height
      if (full > max) {
        clean = false
        hints.push({
          tone: 'warning',
          text: `${slot.label}偏高，图片会等比缩小并在左右留深色边`
        })
      } else if (full < slot.height) {
        clean = false
        hints.push({
          tone: 'warning',
          text: `${slot.label}偏扁，图片会等比缩小并在上下留深色边`
        })
      }
    }
  }

  if (clean && hints.length === 0) {
    hints.push({ tone: 'success', text: '符合推荐尺寸，各展示位均完整显示' })
  }
  return hints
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
