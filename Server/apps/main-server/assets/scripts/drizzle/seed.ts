import ID from '../../../src/shared/ddd/value-objects/identifier.vo'
import { DATABASE } from '../../../src/shared/schemas/kysely'
import { HashedPassword } from '../../../src/user/domain/model/password-hash.vo'
import { UserRoleTypeEnum } from '../../../src/user/types/user-role-type.enum'
import { parse } from '@ltd/j-toml'
import { readFileSync } from 'fs'
import { Kysely, MysqlDialect } from 'kysely'
import { createPool } from 'mysql2'
import { resolve } from 'path'

const env = process.env.NODE_ENV ?? 'development'

const loadTomlFrom = (path: string): Record<string, any> => {
  return parse(readFileSync(path, 'utf-8'), { bigint: false })
}

const configInToml = loadTomlFrom(resolve(__dirname, `../../configs/${env}.config.toml`))

const dialect = new MysqlDialect({
  pool: createPool({
    database: configInToml.db.mysql.database,
    host: configInToml.db.mysql.host,
    user: configInToml.db.mysql.user,
    password: configInToml.db.mysql.password,
    port: configInToml.db.mysql.port,
    connectionLimit: 10
  })
})

const db = new Kysely<DATABASE>({
  dialect
})

const prepare = async () => {
  const tenantId = ID.generate().value
  await db
    .insertInto('tenants')
    .values([
      {
        id: tenantId,
        name: 'tenant1'
      }
    ])
    .execute()

  const adminUserId1 = ID.generate().value
  const adminUserId2 = ID.generate().value
  const adminUserId3 = ID.generate().value
  const tenantAdminId1 = ID.generate().value
  const tenantAdminId2 = ID.generate().value
  const tenantAdminId3 = ID.generate().value
  await db
    .insertInto('users')
    .values([
      {
        id: adminUserId1,
        role: UserRoleTypeEnum.ADMIN,
        nickname: 'admin1'
      },
      {
        id: adminUserId2,
        role: UserRoleTypeEnum.ADMIN,
        nickname: 'admin2'
      },
      {
        id: adminUserId3,
        role: UserRoleTypeEnum.ADMIN,
        nickname: 'admin3'
      },
      {
        id: tenantAdminId1,
        role: UserRoleTypeEnum.TENANT_ADMIN,
        nickname: 'tenantAdmin1',
        tenantId
      },
      {
        id: tenantAdminId2,
        role: UserRoleTypeEnum.TENANT_ADMIN,
        nickname: 'tenantAdmin2',
        tenantId
      },
      {
        id: tenantAdminId3,
        role: UserRoleTypeEnum.TENANT_ADMIN,
        nickname: 'tenantAdmin3',
        tenantId
      }
    ])
    .execute()

  const adminAccount1 = 'admin1'
  const adminAccount2 = 'admin2'
  const adminAccount3 = 'admin3'
  const adminPassword1 = HashedPassword.fromPlainPassword('111111').hashedPasswordStr
  const adminPassword2 = HashedPassword.fromPlainPassword('111111').hashedPasswordStr
  const adminPassword3 = HashedPassword.fromPlainPassword('111111').hashedPasswordStr
  const tenantAdminAccount1 = 'tenant_admin1'
  const tenantAdminAccount2 = 'tenant_admin2'
  const tenantAdminAccount3 = 'tenant_admin3'
  const tenantAdminPassword1 = HashedPassword.fromPlainPassword('111111').hashedPasswordStr
  const tenantAdminPassword2 = HashedPassword.fromPlainPassword('111111').hashedPasswordStr
  const tenantAdminPassword3 = HashedPassword.fromPlainPassword('111111').hashedPasswordStr
  await db
    .insertInto('normal_passports')
    .values([
      {
        username: adminAccount1,
        password: adminPassword1,
        userId: adminUserId1
      },
      {
        username: adminAccount2,
        password: adminPassword2,
        userId: adminUserId2
      },
      {
        username: adminAccount3,
        password: adminPassword3,
        userId: adminUserId3
      },
      {
        username: tenantAdminAccount1,
        password: tenantAdminPassword1,
        userId: tenantAdminId1
      },
      {
        username: tenantAdminAccount2,
        password: tenantAdminPassword2,
        userId: tenantAdminId2
      },
      {
        username: tenantAdminAccount3,
        password: tenantAdminPassword3,
        userId: tenantAdminId3
      }
    ])
    .execute()
}

prepare().then(() => {
  db.destroy()
})
