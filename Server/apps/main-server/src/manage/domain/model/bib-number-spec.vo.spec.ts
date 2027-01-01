import { BibNoSpec } from './bib-number-spec.vo'

describe('BibNoSpec', () => {
  it('前后缀为 null 时正常构造', () => {
    const spec = new BibNoSpec(1, 100, null, null)
    expect(spec.prefix).toBeNull()
    expect(spec.suffix).toBeNull()
    expect(spec.startNo).toBe(1)
    expect(spec.endNo).toBe(100)
  })

  it('前后缀为空串时按未设置处理，不再抛错', () => {
    const spec = new BibNoSpec(1, 100, '', '   ')
    expect(spec.prefix).toBeNull()
    expect(spec.suffix).toBeNull()
  })

  it('前后缀允许字母、连字符与下划线', () => {
    const spec = new BibNoSpec(1, 100, 'KT-', '_final')
    expect(spec.prefix).toBe('KT-')
    expect(spec.suffix).toBe('_final')
  })

  it('前后缀含数字或其他字符时报错', () => {
    expect(() => new BibNoSpec(1, 100, 'KT1', null)).toThrow('Invalid prefix')
    expect(() => new BibNoSpec(1, 100, null, '2026')).toThrow('Invalid prefix')
  })

  it('起止号码必须为正整数且起始小于结束', () => {
    expect(() => new BibNoSpec(0, 100, null, null)).toThrow('Invalid startNo')
    expect(() => new BibNoSpec(1, 0, null, null)).toThrow('Invalid startNo')
    expect(() => new BibNoSpec(100, 100, null, null)).toThrow('startNo should be less than endNo')
    expect(() => new BibNoSpec(101, 100, null, null)).toThrow('startNo should be less than endNo')
    expect(() => new BibNoSpec(1.5, 100, null, null)).toThrow('Invalid startNo')
  })
})
