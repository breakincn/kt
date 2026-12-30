import { Photo } from '../../shared/ddd/value-objects/photo.vo'
import { TeamQueryRepo } from './team-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class TeamQueryService {
  constructor(@Inject(TeamQueryRepo) private readonly teamQueryRepo: TeamQueryRepo) {}

  public async getOwnedTeamsByUserId(userId: string) {
    const result = await this.teamQueryRepo.getOwnerTeamsByUserId(userId)
    result.forEach((r) => {
      ;(r as any).logo = Photo.fullUrl(r.logoPath) as any
      delete (r as any).logoPath
    })
    return result
  }

  public async getJoinedTeamsByUserId(userId: string) {
    const result = await this.teamQueryRepo.getJoinedTeamsByUserId(userId)
    result.forEach((r) => {
      ;(r as any).logo = Photo.fullUrl(r.logoPath) as any
      delete (r as any).logoPath
    })
    return result
  }

  public async getTeam(teamId: string) {
    const result = await this.teamQueryRepo.getTeam(teamId)
    if (result) {
      ;(result as any).logo = Photo.fullUrl(result.logoPath) as any
      delete (result as any).logoPath
      result.members.forEach((m) => {
        if (m.user) {
          ;(m.user as any).avatar = m.user.avatarPath ? (Photo.fullUrl(m.user.avatarPath) as any) : null
          delete (m.user as any).avatarPath
        }
        if (m.athlete) {
          ;(m.athlete as any).artPhoto = m.athlete.artPhotoPath ? (Photo.fullUrl(m.athlete.artPhotoPath) as any) : null
          delete (m.athlete as any).artPhotoPath
        }
        if (m.card) {
          ;(m.card as any).idCardPhoto = m.card.idCardPhoto ? m.card.idCardPhoto.map((p) => Photo.fullUrl(p)) : null
          ;(m.card as any).insurance = m.card.insurance ? m.card.insurance.map((p) => Photo.fullUrl(p)) : null
        }
      })
    }
    return result ?? null
  }
}
