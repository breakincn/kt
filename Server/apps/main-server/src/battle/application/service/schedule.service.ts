import { EventRepo } from '../../../manage/domain/port/event.repo'
import { MatchRepo } from '../../../manage/domain/port/match.repo'
import { DateTimeHelper } from '../../../shared/utils/date/date-time-helper'
import { ScheduleFactory } from '../../domain/factory/schedule.factory'
import { ArenaSchema } from '../../domain/model/match-schedule/arena-schema.vo'
import { Unit } from '../../domain/model/match-schedule/unit.entity'
import { Phase } from '../../domain/model/phase/phase.entity'
import { ArenaRepo } from '../../domain/repo/arena.repo'
import { FormatRepo } from '../../domain/repo/format.repo'
import { ParticipantRepo } from '../../domain/repo/participant.repo'
import { PhaseRepo } from '../../domain/repo/phase.repo'
import { MatchScheduleRepo } from '../../domain/repo/schedule.repo'
import { ArenaManageService } from '../../domain/service/arena-manage.service'
import { MatchScheduleManageService } from '../../domain/service/match-schedule-manage.service'
import { PhaseManageService } from '../../domain/service/phase-manage.service'
import { PhaseAliasEnum } from '../../type/phase-alias.enum'
import { Transactional } from '@nestjs-cls/transactional'
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common'

@Injectable()
export class MatchScheduleService {
  constructor(
    @Inject(EventRepo) private readonly eventRepo: EventRepo,
    @Inject(MatchRepo) private readonly matchRepo: MatchRepo,
    @Inject(PhaseRepo) private readonly phaseRepo: PhaseRepo,
    @Inject(FormatRepo) private readonly formatRepo: FormatRepo,
    @Inject(ParticipantRepo) private readonly participantRepo: ParticipantRepo,
    @Inject(ArenaRepo) private readonly arenaRepo: ArenaRepo,
    @Inject(MatchScheduleRepo) private readonly matchScheduleRepo: MatchScheduleRepo,
    private readonly scheduleFactory: ScheduleFactory,
    private readonly phaseManageService: PhaseManageService,
    private readonly scheduleManageService: MatchScheduleManageService,
    private readonly arenaManageService: ArenaManageService
  ) {}

  @Transactional()
  public async createOrModifySchedule(
    tenantId: string,
    matchId: string,
    plans: {
      id: string | null
      expectedStartFrom: Date | null
      expectedEndAt: Date | null
      sections: { id: string | null; phaseId: string; alias: PhaseAliasEnum; cypher: number }[]
      arenaSchema: { name: string; referees: string[][] } | null
    }[]
  ) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new Error('match not found')
    let schedule = await this.matchScheduleRepo.getScheduleByMatch(match)
    if (schedule && schedule.units.some((unit) => !unit.isNew())) {
      throw new BadRequestException('赛程已生成场次，不能修改')
    }
    if (!schedule) schedule = this.scheduleFactory.create(match)
    await this.scheduleManageService.updatePlans(schedule, plans)
    await this.matchScheduleRepo.save(schedule)
  }

  public async getAvailableSections(tenantId: string, matchId: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new Error('match not found')
    const sectionsOfAllEvents = []
    const events = await this.eventRepo.getEventsByMatchId(matchId)
    for (const event of events) {
      const format = await this.formatRepo.getFormatByEvent(event)
      if (!format) continue
      const sections = format.phases.map((phase) => {
        return phase.alias.map((alias) => {
          return {
            phaseId: phase.id.value,
            phaseName: phase.name.content,
            PhaseType: phase.type.name,
            alias: alias
          }
        })
      })
      const sectionsOfEvent = {
        eventId: event.id.value,
        eventName: event.name.content,
        sections: sections
      }
      sectionsOfAllEvents.push(sectionsOfEvent)
    }
    return sectionsOfAllEvents
  }

  public async getSchedule(tenantId: string, matchId: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new Error('match not found')
    const schedule = await this.matchScheduleRepo.getScheduleByMatch(match)
    if (!schedule) return null
    return schedule.units.map((unit) => {
      return {
        id: unit.id.value,
        index: unit.index,
        status: unit.status.name,
        expectedStartFrom: unit.expectedStartFrom
          ? new DateTimeHelper(unit.expectedStartFrom).formatToLocalDateTimeString()
          : null,
        expectedEndAt: unit.expectedEndAt ? new DateTimeHelper(unit.expectedEndAt).formatToLocalDateTimeString() : null,
        actualStartFrom: unit.actualStartFrom
          ? new DateTimeHelper(unit.actualStartFrom).formatToLocalDateTimeString()
          : null,
        actualEndAt: unit.actualEndAt ? new DateTimeHelper(unit.actualEndAt).formatToLocalDateTimeString() : null,
        sections: unit.sections.map((section) => {
          return {
            id: section.id.value,
            phaseId: section.phaseId.value,
            alias: section.alias,
            cypher: section.cypher
          }
        }),
        arenaSchema: unit.arenaSchema
          ? {
              name: unit.arenaSchema.name.content,
              referees: unit.arenaSchema.referees.map((referee) => {
                return referee.map((r) => {
                  return r.value
                })
              })
            }
          : null
      }
    })
  }

  @Transactional()
  public async generateUnitBattles(tenantId: string, matchId: string, unitId: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new NotFoundException('赛事不存在或无权访问')
    const schedule = await this.matchScheduleRepo.getScheduleByMatch(match)
    if (!schedule) throw new NotFoundException('赛程不存在')
    const unit = schedule.units.find((u) => u.id.value === unitId)
    if (!unit) throw new NotFoundException('单元不存在')
    if (unit.sections.length === 0) throw new BadRequestException('单元尚未配置阶段')
    if (!unit.arenaSchema) throw new BadRequestException('单元尚未配置舞台方案')
    const totalCypher = unit.sections.reduce((sum, section) => sum + section.cypher, 0)
    if (unit.arenaSchema.referees.length < totalCypher) throw new BadRequestException('舞台方案裁判组数不足')

    const phases: { phaseId: string; name: string; status: string; battleCount: number }[] = []
    for (const section of unit.sections) {
      const phase = await this.phaseRepo.getPhaseById(section.phaseId.value)
      if (!phase) throw new NotFoundException('阶段不存在')
      if (!phase.isNew()) {
        phases.push(this.describePhase(phase))
        continue
      }
      const event = await this.eventRepo.getEventById(phase.eventId.value)
      if (!event) throw new NotFoundException('项目不存在')
      const format = await this.formatRepo.getFormatByEvent(event)
      if (!format) throw new NotFoundException('赛制不存在')
      const participants = await this.participantRepo.getParticipantsByEvent(event)
      try {
        await this.phaseManageService.initialize(event, format, participants, phase)
      } catch (error) {
        throw new BadRequestException((error as Error).message)
      }
      await this.eventRepo.save(event)
      await this.phaseRepo.save([phase])
      phases.push(this.describePhase(phase))
    }

    unit.setRunning()
    await this.matchScheduleRepo.save(schedule)
    return { unitId: unit.id.value, phases }
  }

  private describePhase(phase: Phase) {
    return {
      phaseId: phase.id.value,
      name: phase.name.content,
      status: phase.status.name,
      battleCount: phase.groups.reduce((sum, group) => sum + group.battles.length, 0)
    }
  }

  public async startOrContinueMatchSchedule(tenantId: string, matchId: string, arenaSchema: ArenaSchema) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new Error('match not found')
    const matchSchedule = await this.matchScheduleRepo.getScheduleByMatch(match)
    if (!matchSchedule) throw new Error('schedule not found')
    const executableUnit = matchSchedule.executableUnit()
    executableUnit.arenaSchema = new ArenaSchema(arenaSchema.name, arenaSchema.referees)
    executableUnit.setRunning()
    match.setRunning()
    matchSchedule.setRunning()
    await this.initializeUnit(executableUnit)
    await this.matchRepo.save(match)
    await this.matchScheduleRepo.save(matchSchedule)
  }

  public async initializeUnit(unit: Unit) {
    // init phase
    const phases: Phase[] = []
    for (const section of unit.sections) {
      const phase = await this.phaseRepo.getPhaseById(section.phaseId.value)
      if (!phase) throw new Error('phase not found')
      const event = await this.eventRepo.getEventById(phase.eventId.value)
      if (!event) throw new Error('event not found')
      const format = await this.formatRepo.getFormatByEvent(event)
      if (!format) throw new Error('format not found')
      const participants = await this.participantRepo.getParticipantsByEvent(event)
      await this.phaseManageService.initialize(event, format, participants, phase)
      phases.push(phase)
      await this.eventRepo.save(event)
      await this.phaseRepo.save([phase])
    }
    // init arena
    const arena = await this.arenaRepo.getArenaByMatchId(unit.matchId.value)
    if (!arena) throw new Error('arena not found')
    await this.arenaManageService.initialize(arena, phases, unit)
    arena.ready()
    await this.arenaRepo.save(arena)
  }
}
