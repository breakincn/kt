import { Transform } from 'class-transformer'
import { isDateString } from 'class-validator'

export function TransformDateStrToDate() {
  return Transform(({ value }: { value: string }) => {
    const isValidDate = isDateString(value)
    if (!isValidDate) {
      throw new Error("Property 'from_date' should be a valid ISO8601 date string")
    }
    return new Date(value)
  })
}
