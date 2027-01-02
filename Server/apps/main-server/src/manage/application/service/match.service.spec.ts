import { MatchFactory } from '../../domain/factory/match.factory'
import { MatchStatusEnum } from '../../types/match-status.enum'
import { MatchService } from './match.service'
import { BadRequestException } from '@nestjs/common'

function createMatch(status: MatchStatusEnum, visualUrlOrPath: string | null = null) {
  return MatchFactory.create({
    id: 'match-1',
    name: '测试赛事',
    visualUrlOrPath,
    competitionStartFrom: new Date('2027-01-01T09:00:00'),
    competitionEndAt: new Date('2027-01-01T18:00:00'),
    status,
    location: null,
    seasonId: null,
    tenantId: 'tenant-1'
  })
}

function createService(status: MatchStatusEnum, visualUrlOrPath: string | null = null) {
  const match = createMatch(status, visualUrlOrPath)
  const matchRepo = {
    getMatchByIdAndTenantId: jest.fn().mockResolvedValue(match),
    save: jest.fn().mockResolvedValue(undefined)
  }
  const service = new MatchService(
    matchRepo as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any
  )
  return { service, match, matchRepo }
}

describe('MatchService.changeVisual', () => {
  it('进行中的赛事可以修改宣传图', async () => {
    const { service, matchRepo } = createService(MatchStatusEnum.RUNNING)
    await service.changeVisual('tenant-1', 'match-1', 'https://cdn.example.com/new.png')
    expect(matchRepo.save).toHaveBeenCalledTimes(1)
    const saved = matchRepo.save.mock.calls[0][0]
    expect(saved.visual?.path).toBe('https://cdn.example.com/new.png')
  })

  it('宣传图留空时清空赛事自身宣传图', async () => {
    const { service, matchRepo } = createService(MatchStatusEnum.RUNNING, 'https://cdn.example.com/old.png')
    await service.changeVisual('tenant-1', 'match-1', null)
    const saved = matchRepo.save.mock.calls[0][0]
    expect(saved.visual).toBeNull()
  })

  it('已结束的赛事拒绝修改宣传图', async () => {
    const { service, matchRepo } = createService(MatchStatusEnum.FINISHED)
    await expect(
      service.changeVisual('tenant-1', 'match-1', 'https://cdn.example.com/new.png')
    ).rejects.toThrow(BadRequestException)
    expect(matchRepo.save).not.toHaveBeenCalled()
  })
})
