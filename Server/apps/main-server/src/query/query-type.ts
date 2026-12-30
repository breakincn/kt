import {
  activities,
  athletes,
  cards,
  events,
  introductions,
  matches,
  moments,
  officials,
  seasons,
  teamMembers,
  teams,
  tenants
} from '../shared/schemas'
import { Kyselify } from 'drizzle-orm/kysely'
import { Selectable } from 'kysely'

export type TenantQuery = Selectable<Kyselify<typeof tenants>>
export type SeasonQuery = Selectable<Kyselify<typeof seasons>>
export type IntroductionQuery = Selectable<Kyselify<typeof introductions>>
export type MatchQuery = Selectable<Kyselify<typeof matches>>
export type MomentQuery = Selectable<Kyselify<typeof moments>>
export type EventQuery = Selectable<Kyselify<typeof events>>
export type OfficialQuery = Selectable<Kyselify<typeof officials>>
export type AthleteQuery = Selectable<Kyselify<typeof athletes>>
export type CardQuery = Selectable<Kyselify<typeof cards>>
export type TeamQuery = Selectable<Kyselify<typeof teams>>
export type TeamMemberQuery = Selectable<Kyselify<typeof teamMembers>>
export type ActivityQuery = Selectable<Kyselify<typeof activities>>
