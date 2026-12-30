import { TeamQuery } from '../query-type'

export const TeamQueryRepo = Symbol('TeamQueryRepo')

export interface TeamQueryRepo {
  getOwnerTeamsByUserId(userId: string): Promise<TeamQuery[]>
  getJoinedTeamsByUserId(userId: string): Promise<TeamQuery[]>
  getTeam(teamId: string): Promise<
    | {
        id: string
        name: string
        description: string
        logoPath: string
        clubName: string | null
        country: string | null
        invite: { code: string; expiredAt: string } | null
        members: {
          id: string
          user: {
            id: string
            nickname: string | null
            avatarPath: string | null
          } | null
          isOwner: boolean
          athlete: {
            id: string
            nickname: string | null
            country: string | null
            artPhotoPath: string | null
          } | null
          card: {
            name: string | null
            phone: string | null
            idCard: string | null
            idCardPhoto: string[] | null
            insurance: string[] | null
            emergency: string | null
          } | null
        }[]
      }
    | undefined
  >
}
