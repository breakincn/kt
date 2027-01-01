import { Location, composeRegionAddress, normalizeRegion } from './location.vo'

describe('Location', () => {
  it('无结构化字段时按自由文本保存（兼容旧数据）', () => {
    const location = new Location(null, '  上海市某体育馆  ')
    expect(location.address.content).toBe('上海市某体育馆')
    expect(location.region).toBeNull()
    expect(location.coordinate).toBeNull()
  })

  it('结构化地址按省市区 + 详细地址拼出完整 address', () => {
    const location = new Location(null, '客户端传的地址会被覆盖', {
      province: '广东省',
      city: '东莞市',
      district: '东城街道',
      detail: '鸿福路 200 号体育馆'
    })
    expect(location.region).toEqual({
      province: '广东省',
      city: '东莞市',
      district: '东城街道',
      detail: '鸿福路 200 号体育馆'
    })
    expect(location.address.content).toBe('广东省 东莞市 东城街道 鸿福路 200 号体育馆')
  })

  it('直辖市省、市同名时只保留一次', () => {
    const location = new Location(null, '', {
      province: '上海市',
      city: '上海市',
      district: '徐汇区',
      detail: '漕溪北路 1111 号'
    })
    expect(location.address.content).toBe('上海市 徐汇区 漕溪北路 1111 号')
  })

  it('省直辖县级市 district 为空串时只拼省与县级市', () => {
    const location = new Location(null, '', {
      province: '湖北省',
      city: '仙桃市',
      district: '',
      detail: '体育广场'
    })
    expect(location.region).toEqual({ province: '湖北省', city: '仙桃市', district: '', detail: '体育广场' })
    expect(location.address.content).toBe('湖北省 仙桃市 体育广场')
  })

  it('结构化字段不完整时忽略结构，回退自由文本 address', () => {
    expect(normalizeRegion({ province: '上海市', city: '上海市', detail: '  ' })).toBeNull()
    expect(normalizeRegion({ detail: '只有详细地址' })).toBeNull()
    expect(normalizeRegion({ province: '  ', city: '', district: '', detail: '' })).toBeNull()

    const location = new Location(null, '手填地址', { province: '上海市', city: null, detail: null })
    expect(location.region).toBeNull()
    expect(location.address.content).toBe('手填地址')
  })

  it('字段首尾空白会被清理，保留坐标', () => {
    const location = new Location({ latitude: 31.18, longitude: 121.43 }, '', {
      province: ' 上海市 ',
      city: ' 上海市 ',
      district: ' 徐汇区 ',
      detail: ' 漕溪北路 1111 号 '
    })
    expect(location.region).toEqual({
      province: '上海市',
      city: '上海市',
      district: '徐汇区',
      detail: '漕溪北路 1111 号'
    })
    expect(location.coordinate?.latitude).toBe(31.18)
    expect(location.coordinate?.longitude).toBe(121.43)
    expect(composeRegionAddress(location.region!)).toBe('上海市 徐汇区 漕溪北路 1111 号')
  })
})
