/**
 * 是否启用 Redis。
 *
 * 微信云托管不内置 Redis，未提供 REDIS_HOST 时服务端自动降级为“单实例内存模式”：
 * - 登录会话 / refresh token 存进程内存（重启后需重新登录）
 * - Socket.IO 使用默认内存适配器
 * - 运动员 Excel 导入队列（BullMQ）暂不挂载
 *
 * 显式配置 REDIS_ENABLED=true/false 可强制开关；否则按 REDIS_HOST 是否存在且非本机地址判断。
 */
export function isRedisEnabled(): boolean {
  const flag = (process.env.REDIS_ENABLED || '').trim().toLowerCase()
  if (flag === 'true' || flag === '1') return true
  if (flag === 'false' || flag === '0') return false

  const host = (process.env.REDIS_HOST || '').trim()
  if (!host) return false
  if (host === '127.0.0.1' || host === 'localhost' || host === '::1') return false
  return true
}
