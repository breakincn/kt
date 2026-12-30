import { Group } from '../model/group/group.entity'

export const GroupRepo = Symbol('GroupRepo')

export interface GroupRepo {
  save(groups: Group[]): Promise<void>
  delete(groups: Group[]): Promise<void>
  getGroupById(groupId: string): Promise<Group | undefined>
  getGroupsByPhaseId(phaseId: string): Promise<Group[]>
}
