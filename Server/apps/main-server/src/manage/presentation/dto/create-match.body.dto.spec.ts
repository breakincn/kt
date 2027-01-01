import { CreateMatchBodyDTO } from './create-match.body.dto'
import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'

const base = {
  name: '2026 开跳街舞分站赛',
  visual: null,
  competitionStartFrom: '2027-05-01T09:00:00',
  competitionEndAt: '2027-05-03T17:00:00',
  seasonId: null
}

async function validatePayload(location: unknown) {
  const dto = plainToInstance(CreateMatchBodyDTO, { ...base, location })
  return validate(dto as object)
}

describe('CreateMatchBodyDTO location', () => {
  it('location 为 null 时通过', async () => {
    expect(await validatePayload(null)).toHaveLength(0)
  })

  it('仅自由文本地址（旧客户端 / 旧数据回写）通过', async () => {
    const errors = await validatePayload({ coordinate: null, address: '上海市某体育馆' })
    expect(errors).toHaveLength(0)
  })

  it('完整的结构化地址通过', async () => {
    const errors = await validatePayload({
      coordinate: null,
      address: '上海市 徐汇区 漕溪北路 1111 号',
      province: '上海市',
      city: '上海市',
      district: '徐汇区',
      detail: '漕溪北路 1111 号'
    })
    expect(errors).toHaveLength(0)
  })

  it('省直辖县级市 district 为空串时通过', async () => {
    const errors = await validatePayload({
      coordinate: null,
      address: '湖北省 仙桃市 体育广场',
      province: '湖北省',
      city: '仙桃市',
      district: '',
      detail: '体育广场'
    })
    expect(errors).toHaveLength(0)
  })

  it('选了省市区但缺详细地址时报错', async () => {
    const errors = await validatePayload({
      coordinate: null,
      address: '上海市 徐汇区',
      province: '上海市',
      city: '上海市',
      district: '徐汇区',
      detail: ''
    })
    const messages = JSON.stringify(errors)
    expect(errors.length).toBeGreaterThan(0)
    expect(messages).toContain('请填写详细地址')
  })

  it('只填详细地址但没选省市区时报错', async () => {
    const errors = await validatePayload({
      coordinate: null,
      address: '漕溪北路 1111 号',
      detail: '漕溪北路 1111 号'
    })
    const messages = JSON.stringify(errors)
    expect(errors.length).toBeGreaterThan(0)
    expect(messages).toContain('请选择省')
  })
})
