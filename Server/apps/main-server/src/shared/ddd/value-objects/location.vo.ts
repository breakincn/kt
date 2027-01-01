import { ValueObject } from '../value-object'
import { Text } from './text.vo'

class Coordinate extends ValueObject {
  private _latitude: number
  private _longitude: number

  constructor(latitude: number, longitude: number) {
    super()
    this._latitude = latitude
    this._longitude = longitude
  }

  get latitude(): number {
    return this._latitude
  }

  get longitude(): number {
    return this._longitude
  }
}

/**
 * 结构化行政区划地址。
 * district 允许为空串：省直辖县级市（如 湖北省 仙桃市）只有省 + 县级市两级。
 */
export type Region = {
  province: string
  city: string
  district: string
  detail: string
}

export type RegionInput = {
  province?: string | null
  city?: string | null
  district?: string | null
  detail?: string | null
}

export type LocationInput = RegionInput & {
  coordinate: { latitude: number; longitude: number } | null
  address: string
}

function trimOrEmpty(value?: string | null): string {
  return typeof value === 'string' ? value.trim() : ''
}

/**
 * 四个字段全空视为「未使用结构化地址」；只填了一部分（缺省/市/详细地址）同样返回 null，
 * 回退到自由文本 address，避免存入无法解析的半截结构。
 */
export function normalizeRegion(input?: RegionInput | null): Region | null {
  if (!input) return null
  const province = trimOrEmpty(input.province)
  const city = trimOrEmpty(input.city)
  const district = trimOrEmpty(input.district)
  const detail = trimOrEmpty(input.detail)
  if (!province && !city && !district && !detail) return null
  if (!province || !city || !detail) return null
  return { province, city, district, detail }
}

/**
 * 拼接完整地址：直辖市（省与市同名）等相邻重复项只保留一次，例如
 * 上海市 / 上海市 / 徐汇区 / 漕溪北路 1111 号 → 「上海市 徐汇区 漕溪北路 1111 号」
 */
export function composeRegionAddress(region: Region): string {
  const parts: string[] = []
  for (const raw of [region.province, region.city, region.district, region.detail]) {
    const value = raw.trim()
    if (value && parts[parts.length - 1] !== value) parts.push(value)
  }
  return parts.join(' ')
}

export class Location extends ValueObject {
  private _coordinate: Coordinate | null
  private _address: Text
  private _region: Region | null

  constructor(coordinate: { latitude: number; longitude: number } | null, address: string, region?: RegionInput | null) {
    super()
    this._coordinate = coordinate ? new Coordinate(coordinate.latitude, coordinate.longitude) : null
    this._region = normalizeRegion(region)
    // 有结构化地址时以结构化字段拼出的完整地址为准，保证 address 与省市区/详细地址一致
    this._address = new Text(this._region ? composeRegionAddress(this._region) : address.trim())
  }

  get coordinate(): Coordinate | null {
    return this._coordinate
  }

  get address(): Text {
    return this._address
  }

  get region(): Region | null {
    return this._region
  }
}
