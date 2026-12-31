/**
 * 小程序端各展示位的实际显示比例（来自 Miniprogram 的 wxss，单位 rpx）。
 *
 * 关键事实：小程序端只展示 visual（宣传图），从不展示 logo；
 * 而同一张 visual 会被多个不同比例的展示位复用，且都用 mode="aspectFill"
 * ——即「等比缩放后居中裁切」。所以不裁剪的话主体必然被切掉。
 */
export type DisplaySlot = {
  key: string
  label: string
  /** 小程序端实际渲染尺寸（rpx） */
  width: number
  height: number
  /** 在哪些页面出现 */
  where: string
}

/** 赛季宣传图 visual 的展示位 */
export const SEASON_VISUAL_SLOTS: DisplaySlot[] = [
  { key: 'seasonCard', label: '赛季列表卡片', width: 220, height: 168, where: '赛季列表页' },
  { key: 'seasonHero', label: '赛季详情横幅', width: 750, height: 240, where: '赛季详情页顶部' }
]

/** 赛事宣传图 visual 的展示位 */
export const MATCH_VISUAL_SLOTS: DisplaySlot[] = [
  { key: 'matchCover', label: '赛事列表封面', width: 152, height: 152, where: '赛事列表页 / 赛季详情页' },
  { key: 'matchHero', label: '赛事详情横幅', width: 750, height: 240, where: '赛事详情页顶部' }
]

/** 宽高比，裁剪框用它锁定比例 */
export function slotAspect(slot: DisplaySlot): number {
  return slot.width / slot.height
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
