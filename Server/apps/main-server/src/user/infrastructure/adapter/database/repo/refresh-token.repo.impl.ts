import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { RefreshToken } from '../../../../domain/model/refresh-token.entity'
import { RefreshTokenRepo } from '../../../../domain/port/refresh-token.repo'
import { PlatformType } from '../../../../types/payload'
import { RefreshTokenMapper } from '../mapper/refresh-token.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class RefreshTokenRepoImpl implements RefreshTokenRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async save(refreshToken: RefreshToken): Promise<void> {
    const refreshTokenPO = RefreshTokenMapper.toPO(refreshToken)
    await this.txHost.tx
      .insertInto('refresh_tokens')
      .values(refreshTokenPO)
      .onDuplicateKeyUpdate(refreshTokenPO)
      .execute()
  }

  async delete(refreshToken: RefreshToken): Promise<void> {
    const refreshTokenPO = RefreshTokenMapper.toPO(refreshToken)
    await this.txHost.tx
      .deleteFrom('refresh_tokens')
      .where((eb) =>
        eb.and({
          token: refreshTokenPO.token,
          platform: refreshTokenPO.platform,
          userId: refreshTokenPO.userId
        })
      )
      .execute()
  }

  async getRefreshTokenBy(
    userId: string,
    platform: PlatformType,
    token?: string | undefined
  ): Promise<RefreshToken | undefined> {
    let query = this.txHost.tx.selectFrom('refresh_tokens')
    if (token) {
      query = query.where('token', '=', token)
    }
    query = query.where('userId', '=', userId).where('platform', '=', platform)
    const refreshTokenPO = await query.selectAll().executeTakeFirst()
    if (refreshTokenPO) {
      return RefreshTokenMapper.toEntity(refreshTokenPO)
    }
  }
}
