import { ApplicationStateEnum } from '../../enroll/types/application-state.enum'
import { ApplicationTypeEnum } from '../../enroll/types/application-type.enum'
import { InputFieldEnum } from '../../enroll/types/input-field.enum'
import { PaymentTypeEnum } from '../../enroll/types/payment-type.enum'
import { UploadFieldEnum } from '../../enroll/types/upload-field.enum'
import { GenderEnum } from '../types/gender.enum'
import { events } from './management.schema'
import { tenants, users } from './user.schema'
import {
  datetime,
  int,
  json,
  longtext,
  mysqlEnum,
  mysqlTable,
  timestamp,
  unique,
  varchar
} from 'drizzle-orm/mysql-core'

export const cards = mysqlTable('cards', {
  id: varchar('id', { length: 40 }).primaryKey(),
  name: varchar('name', { length: 255 }),
  phone: varchar('phone', { length: 255 }),
  idCard: varchar('idCard', { length: 255 }),
  idCardPhoto: json('idCardPhoto').$type<string[]>(),
  insurance: json('insurance').$type<string[]>(),
  emergency: varchar('emergency', { length: 255 }),
  userId: varchar('userId', { length: 40 })
    .references(() => users.id, {
      onDelete: 'cascade'
    })
    .notNull()
    .unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const activities = mysqlTable(
  'activities',
  {
    id: varchar('id', { length: 40 }).primaryKey(),
    maxNumOfApps: int('maxNumOfApps').notNull(),
    requirement: json('requirement')
      .$type<{
        birthdayRequirement: {
          startFrom: string | null
          endAt: string | null
        } | null
        genderRequirement: GenderEnum | null
        teamMemberAmountRequirement: {
          min: number
          max: number
        } | null
      }>()
      .notNull(),
    registrationStartFrom: datetime('registrationStartFrom').notNull(),
    registrationEndAt: datetime('registrationEndAt').notNull(),
    checkInStartFrom: datetime('checkInStartFrom'),
    checkInEndAt: datetime('checkInEndAt'),
    inputFields: json('inputFields').$type<InputFieldEnum[]>().notNull(),
    uploadFields: json('uploadFields').$type<UploadFieldEnum[]>().notNull(),
    payment: json('payment').$type<{ paymentType: PaymentTypeEnum; fee: number | null }>().notNull(),
    remark: longtext('remark'),
    eventId: varchar('eventId', { length: 40 })
      .references(() => events.id, {
        onDelete: 'cascade'
      })
      .notNull(),
    tenantId: varchar('tenantId', { length: 40 })
      .references(() => tenants.id, {
        onDelete: 'cascade'
      })
      .notNull()
  },
  (t) => ({
    specificationsUnq1: unique().on(t.eventId)
  })
)

export const applications = mysqlTable('applications', {
  id: varchar('id', { length: 40 }).primaryKey(),
  state: mysqlEnum('state', [
    ApplicationStateEnum.APPROVED,
    ApplicationStateEnum.REJECTED,
    ApplicationStateEnum.PENDING,
    ApplicationStateEnum.NO_SHOW,
    ApplicationStateEnum.CHECKED_IN
  ]).notNull(),
  bibNo: varchar('bibNo', { length: 255 }),
  userId: varchar('userId', { length: 40 }).references(() => users.id, {
    onDelete: 'cascade'
  }),
  activityId: varchar('activityId', { length: 40 })
    .references(() => activities.id, {
      onDelete: 'cascade'
    })
    .notNull(),
  type: mysqlEnum('type', [ApplicationTypeEnum.PERSONAL, ApplicationTypeEnum.GROUP]).notNull(),
  representId: varchar('representId', { length: 40 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 255 }).notNull(),
  profiles: json('profiles')
    .$type<
      {
        athleteId: string
        name: string
        phone: string
        idCard: string | null
        emergency: string | null
        idCardPhoto: string[] | null
        insurance: string[] | null
      }[]
    >()
    .notNull(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})
