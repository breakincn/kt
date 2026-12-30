import { parse } from '@ltd/j-toml'
import { readFileSync } from 'fs'

export function loadTomlFrom(path: string): Record<string, any> {
  return parse(readFileSync(path, 'utf-8'), { bigint: false })
}
