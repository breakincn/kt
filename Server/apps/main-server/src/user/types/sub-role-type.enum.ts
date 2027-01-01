export enum SubRoleTypeEnum {
  EVENT_OPS = 'eventOps',
  ENROLL_OPS = 'enrollOps',
  SCHEDULE_OPS = 'scheduleOps',
  VIEWER = 'viewer'
}

export const ALL_SUB_ROLES: SubRoleTypeEnum[] = Object.values(SubRoleTypeEnum)
