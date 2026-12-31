import { Photo } from './photo.vo'

const TCB_URL = 'https://7072-prod-d2gwgztbm4482bb16-1581236465.tcb.qcloud.la/web-admin/T1/202612/a.png'

describe('Photo', () => {
  beforeEach(() => {
    Photo.webAdminHost = ''
  })

  it('完整 http(s) 链接原样保留，不再被换成旧测试域名', () => {
    const photo = new Photo(TCB_URL)

    expect(photo.path).toBe(TCB_URL)
    expect(photo.fullUrl).toBe(TCB_URL)
    expect(Photo.fullUrl(TCB_URL)).toBe(TCB_URL)
  })

  it('历史路径仍用旧域名补全，避免老数据失效', () => {
    expect(Photo.fullUrl('/moments/2024/a.jpg')).toBe(`${Photo.HOST}/moments/2024/a.jpg`)
  })

  it('历史路径缺少前导斜杠时补上，避免域名与路径粘在一起', () => {
    expect(Photo.fullUrl('moments/2024/a.jpg')).toBe(`${Photo.HOST}/moments/2024/a.jpg`)
  })

  it('Web 后台上传前缀的历史路径改用当前对象存储域名', () => {
    Photo.webAdminHost = 'https://bucket.tcb.qcloud.la'

    expect(Photo.fullUrl('/web-admin/T1/202612/a.png')).toBe('https://bucket.tcb.qcloud.la/web-admin/T1/202612/a.png')
  })

  it('非 http 协议仍按旧逻辑剥成路径', () => {
    expect(new Photo('cloud://env-123/a.png').path).toBe('/a.png')
  })

  it('空值不再抛异常，落到空字符串', () => {
    expect(new Photo('').path).toBe('')
    expect(new Photo(null as unknown as string).path).toBe('')
  })
})
