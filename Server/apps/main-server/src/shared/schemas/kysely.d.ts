import {
  arenaSchemas,
  arenas,
  battles,
  boardDisplays,
  boards,
  breakers,
  cyphers,
  formats,
  gradeSchemas,
  gradings,
  groupMembers,
  groups,
  participants,
  phases,
  referees,
  rounds,
  schedules,
  sections,
  units
} from './battle.schema'
import {
  officiatingAdvancementApplications,
  officiatingAdvancementMappings,
  officiatingAuditLogs,
  officiatingBattleResults,
  officiatingCorrectionCases,
  officiatingPublications,
  officiatingRankingSnapshots,
  officiatingRuleConfigs,
  officiatingScoreCards,
  officiatingTasks
} from './officiating.schema'
import { activities, applications, cards } from './enroll.schema'
import { auditLogs } from './audit.schema'
import {
  athletes,
  events,
  introductions,
  matches,
  moments,
  officials,
  seasons,
  teamMembers,
  teams
} from './management.schema'
import {
  codePassports,
  normalPassports,
  refreshTokens,
  tenantSubAccounts,
  tenants,
  users,
  wechatPassports
} from './user.schema'
import { TransactionalAdapterKysely } from '@nestjs-cls/transactional-adapter-kysely'
import { Kyselify } from 'drizzle-orm/kysely'

export interface DATABASE {
  // users
  tenants: Kyselify<typeof tenants>
  users: Kyselify<typeof users>
  normal_passports: Kyselify<typeof normalPassports>
  code_passports: Kyselify<typeof codePassports>
  wechat_passports: Kyselify<typeof wechatPassports>
  refresh_tokens: Kyselify<typeof refreshTokens>
  tenant_sub_accounts: Kyselify<typeof tenantSubAccounts>
  audit_logs: Kyselify<typeof auditLogs>
  // management
  seasons: Kyselify<typeof seasons>
  matches: Kyselify<typeof matches>
  events: Kyselify<typeof events>
  introductions: Kyselify<typeof introductions>
  moments: Kyselify<typeof moments>
  officials: Kyselify<typeof officials>
  athletes: Kyselify<typeof athletes>
  teams: Kyselify<typeof teams>
  team_members: Kyselify<typeof teamMembers>
  // enrollment
  cards: Kyselify<typeof cards>
  activities: Kyselify<typeof activities>
  applications: Kyselify<typeof applications>
  // battle
  participants: Kyselify<typeof participants>
  formats: Kyselify<typeof formats>
  phases: Kyselify<typeof phases>
  arena_schemas: Kyselify<typeof arenaSchemas>
  schedules: Kyselify<typeof schedules>
  units: Kyselify<typeof units>
  sections: Kyselify<typeof sections>
  grade_schemas: Kyselify<typeof gradeSchemas>
  groups: Kyselify<typeof groups>
  group_members: Kyselify<typeof groupMembers>
  battles: Kyselify<typeof battles>
  referees: Kyselify<typeof referees>
  breakers: Kyselify<typeof breakers>
  rounds: Kyselify<typeof rounds>
  gradings: Kyselify<typeof gradings>
  arenas: Kyselify<typeof arenas>
  cyphers: Kyselify<typeof cyphers>
  boards: Kyselify<typeof boards>
  board_displays: Kyselify<typeof boardDisplays>
  // officiating
  officiating_rule_configs: Kyselify<typeof officiatingRuleConfigs>
  officiating_publications: Kyselify<typeof officiatingPublications>
  officiating_tasks: Kyselify<typeof officiatingTasks>
  officiating_score_cards: Kyselify<typeof officiatingScoreCards>
  officiating_battle_results: Kyselify<typeof officiatingBattleResults>
  officiating_ranking_snapshots: Kyselify<typeof officiatingRankingSnapshots>
  officiating_correction_cases: Kyselify<typeof officiatingCorrectionCases>
  officiating_advancement_mappings: Kyselify<typeof officiatingAdvancementMappings>
  officiating_advancement_applications: Kyselify<typeof officiatingAdvancementApplications>
  officiating_audit_logs: Kyselify<typeof officiatingAuditLogs>
  // bindings: Kyselify<typeof bindings>
}

export type MyKyselyAdapter = TransactionalAdapterKysely<DATABASE>
