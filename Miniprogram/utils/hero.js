/**
 * 详情页横幅（hero）的展示规则。
 *
 * 横幅不再用 aspectFill 居中裁切——那会把竖图的主体切掉。
 * 改为 aspectFit：整张图完整显示，容器高度按图片原始比例自适应，
 * 并限制在 [MIN, MAX] 之间；超出时图片等比缩小居中，四周留深色底，
 * 永远不裁掉任何画面。
 */

/** 横幅容器宽度：页面宽 750rpx 减去 .hero 左右各 24rpx 外边距 */
const HERO_WIDTH_RPX = 702
/** 高度下限：太扁的横图也要给标题留出位置 */
const HERO_MIN_HEIGHT_RPX = 240
/** 高度上限：太高的竖图不能占满整屏 */
const HERO_MAX_HEIGHT_RPX = 560

/**
 * 按图片原始尺寸算出横幅容器高度（rpx）。
 * 取不到有效尺寸时回退到下限，避免容器塌陷。
 */
function computeHeroHeight(naturalWidth, naturalHeight) {
  const width = Number(naturalWidth) || 0
  const height = Number(naturalHeight) || 0
  if (width <= 0 || height <= 0) return HERO_MIN_HEIGHT_RPX
  const fullWidthHeight = Math.round((HERO_WIDTH_RPX * height) / width)
  return Math.min(HERO_MAX_HEIGHT_RPX, Math.max(HERO_MIN_HEIGHT_RPX, fullWidthHeight))
}

/**
 * 从 image 的 bindload 事件里取原始尺寸并算出高度。
 * 事件缺字段时返回 null，调用方保持当前高度不变。
 */
function heroHeightFromLoadEvent(event) {
  const detail = (event && event.detail) || {}
  const width = Number(detail.width) || 0
  const height = Number(detail.height) || 0
  if (width <= 0 || height <= 0) return null
  return computeHeroHeight(width, height)
}

module.exports = {
  HERO_WIDTH_RPX,
  HERO_MIN_HEIGHT_RPX,
  HERO_MAX_HEIGHT_RPX,
  computeHeroHeight,
  heroHeightFromLoadEvent
}
