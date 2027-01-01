/**
 * 省 / 市 / 区县 行政区划数据（来源：china-division 2.7.0，按需加载，不进首屏包）。
 *
 * 归一化规则：
 * - 直辖市：北京的「市辖区/县」占位层折叠为同名的市（北京市 / 北京市 / 东城区），拼接地址时自动去重；
 * - 省直辖县级市（湖北省 仙桃市、海南省 五指山市、新疆 石河子市等）：去掉「省直辖县级行政区划」占位层，
 *   直接作为市级叶子节点，选择路径只有两级；
 * - 港澳台：由 HK-MO-TW.json 合并为 3 个省级节点（香港特别行政区 / 澳门特别行政区 / 台湾省）。
 */

export type RegionOption = {
  value: string
  label: string
  children?: RegionOption[]
}

export type RegionSelection = {
  province: string
  city: string
  district: string
}

type RawDistrict = { code: string; name: string }
type RawCity = { code: string; name: string; children?: RawDistrict[] }
type RawProvince = { code: string; name: string; children: RawCity[] }
type RawHmt = Record<string, Record<string, string[]>>

const MUNICIPAL_PLACEHOLDERS = new Set(['市辖区', '县'])
const DIRECT_COUNTY_PLACEHOLDER = /直辖县级行政区划$/
const HMT_PROVINCE_CODES: Record<string, string> = {
  香港特别行政区: '81',
  澳门特别行政区: '82',
  台湾省: '71'
}

function toDistrictOptions(districts: RawDistrict[] | undefined): RegionOption[] {
  return (districts ?? []).map((district) => ({ value: district.code, label: district.name }))
}

export function normalizeRegionOptions(provinces: RawProvince[], hmt: RawHmt): RegionOption[] {
  const options: RegionOption[] = []

  for (const province of provinces) {
    const cities: RegionOption[] = []
    let municipalityCity: RegionOption | null = null

    for (const city of province.children) {
      if (MUNICIPAL_PLACEHOLDERS.has(city.name)) {
        if (!municipalityCity) {
          municipalityCity = { value: `${province.code}00`, label: province.name, children: [] }
          cities.push(municipalityCity)
        }
        municipalityCity.children!.push(...toDistrictOptions(city.children))
        continue
      }
      if (DIRECT_COUNTY_PLACEHOLDER.test(city.name)) {
        for (const county of city.children ?? []) {
          cities.push({ value: county.code, label: county.name })
        }
        continue
      }
      cities.push({
        value: city.code,
        label: city.name,
        children: toDistrictOptions(city.children)
      })
    }

    options.push({ value: province.code, label: province.name, children: cities })
  }

  for (const [provinceName, cityMap] of Object.entries(hmt)) {
    const provinceCode = HMT_PROVINCE_CODES[provinceName]
    if (!provinceCode) continue
    const cities: RegionOption[] = Object.entries(cityMap).map(([cityName, districts], cityIndex) => {
      const cityCode = `${provinceCode}${String(cityIndex + 1).padStart(2, '0')}`
      return {
        value: cityCode,
        label: cityName,
        children: districts.map((districtName, districtIndex) => ({
          value: `${cityCode}${String(districtIndex + 1).padStart(2, '0')}`,
          label: districtName
        }))
      }
    })
    options.push({ value: provinceCode, label: provinceName, children: cities })
  }

  return options
}

async function loadRawData(): Promise<{ provinces: RawProvince[]; hmt: RawHmt }> {
  const [pcaModule, hmtModule] = await Promise.all([
    import('china-division/dist/pca-code.json'),
    import('china-division/dist/HK-MO-TW.json')
  ])
  const provinces =
    (pcaModule as { default?: RawProvince[] }).default ?? (pcaModule as unknown as RawProvince[])
  const hmt = (hmtModule as { default?: RawHmt }).default ?? (hmtModule as unknown as RawHmt)
  return { provinces, hmt }
}

let optionsPromise: Promise<RegionOption[]> | null = null

/** 首次调用时加载并归一化行政区划数据，之后复用同一 Promise（并发调用只加载一次） */
export function loadRegionOptions(): Promise<RegionOption[]> {
  if (!optionsPromise) {
    optionsPromise = loadRawData()
      .then(({ provinces, hmt }) => normalizeRegionOptions(provinces, hmt))
      .catch((error) => {
        // 加载失败后允许下次重试
        optionsPromise = null
        throw error
      })
  }
  return optionsPromise
}

/** 拼接完整地址；相邻重复项（直辖市 省=市）只保留一次 */
export function composeRegionAddress(selection: RegionSelection, detail: string): string {
  const parts: string[] = []
  for (const raw of [selection.province, selection.city, selection.district, detail]) {
    const value = raw.trim()
    if (value && parts[parts.length - 1] !== value) parts.push(value)
  }
  return parts.join(' ')
}

/** 按已存储的省 / 市 / 区县名称反查 Cascader 的 value 路径；找不到返回 null（按旧自由文本处理） */
export function findRegionPath(
  options: RegionOption[],
  region: { province?: string | null; city?: string | null; district?: string | null }
): string[] | null {
  if (!region.province || !region.city) return null
  const province = options.find((item) => item.label === region.province)
  const city = province?.children?.find((item) => item.label === region.city)
  if (!province || !city) return null

  if (!region.district) {
    // 只有两级：省直辖县级市（叶子节点）
    return city.children?.length ? null : [province.value, city.value]
  }
  const district = city.children?.find((item) => item.label === region.district)
  if (!district) return null
  return [province.value, city.value, district.value]
}

/** 由 Cascader 选中的 value 路径还原省 / 市 / 区县名称 */
export function resolveRegionSelection(options: RegionOption[], path: string[]): RegionSelection | null {
  const [provinceValue, cityValue, districtValue] = path
  const province = options.find((item) => item.value === provinceValue)
  const city = province?.children?.find((item) => item.value === cityValue)
  if (!province || !city) return null

  if (!districtValue) return { province: province.label, city: city.label, district: '' }
  const district = city.children?.find((item) => item.value === districtValue)
  if (!district) return null
  return { province: province.label, city: city.label, district: district.label }
}
