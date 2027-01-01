import { sanitizeAuditPayload } from './audit-writer.service'

describe('sanitizeAuditPayload', () => {
  it('脱敏密码与登录码', () => {
    expect(
      sanitizeAuditPayload({
        username: 'staff01',
        password: 'plain-text',
        oldPassword: 'old',
        newPassword: 'new',
        code: '12345678'
      })
    ).toEqual({
      username: 'staff01',
      password: '***',
      oldPassword: '***',
      newPassword: '***',
      code: '***'
    })
  })

  it('脱敏嵌套结构与数组', () => {
    expect(
      sanitizeAuditPayload({
        plans: [{ name: '决赛', accessToken: 'secret' }],
        nested: { sessionKey: 'secret', keep: 1 }
      })
    ).toEqual({
      plans: [{ name: '决赛', accessToken: '***' }],
      nested: { sessionKey: '***', keep: 1 }
    })
  })

  it('非对象原样返回', () => {
    expect(sanitizeAuditPayload('text')).toBe('text')
    expect(sanitizeAuditPayload(null)).toBeNull()
    expect(sanitizeAuditPayload(undefined)).toBeUndefined()
  })
})
