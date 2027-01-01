import { BadRequestException } from '@nestjs/common'
import { Transform } from 'class-transformer'
import { isDateString } from 'class-validator'

/**
 * 把 ISO8601 日期字符串转成 Date。
 *
 * null / undefined 必须原样放行：全局 ValidationPipe 开了 transform，
 * 转换发生在校验之前，如果这里对 null 抛错，标了 @IsNullable() 的可空日期字段
 * 一旦传 null 就会在转换阶段炸掉（表现为 500），@IsNullable() 形同虚设。
 * 格式错误时抛 BadRequestException，让前端拿到可读的 400 而不是 500。
 */
export function TransformDateStrToDate() {
  return Transform(({ value }: { value: unknown }) => {
    if (value === null || value === undefined) return value
    if (value instanceof Date) return value
    if (typeof value !== 'string' || !isDateString(value)) {
      throw new BadRequestException('日期时间格式不正确，需要 ISO8601 字符串（如 2026-01-01T10:00:00）')
    }
    return new Date(value)
  })
}
