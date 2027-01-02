import { MatchStatusEnum } from '../../manage/types/match-status.enum'
import { MatchQueryService, resolveMatchStatus } from './match-query.service'

describe('resolveMatchStatus', () => {
  const window = {
    status: MatchStatusEnum.NEW,
    competitionStartFrom: new Date('2026-12-01T08:00:00'),
    competitionEndAt: new Date('2027-01-01T07:59:59')
  }

  it('开始前为未开始', () => {
    expect(resolveMatchStatus(window, new Date('2026-11-30T23:59:59'))).toBe(MatchStatusEnum.NEW)
  })

  it('到开始时间即为进行中', () => {
    expect(resolveMatchStatus(window, new Date('2026-12-01T08:00:00'))).toBe(MatchStatusEnum.RUNNING)
  })

  it('时间窗口内为进行中', () => {
    expect(resolveMatchStatus(window, new Date('2026-12-31T17:18:00'))).toBe(MatchStatusEnum.RUNNING)
  })

  it('到结束时间为进行中，超过结束时间才是已结束', () => {
    expect(resolveMatchStatus(window, new Date('2027-01-01T07:59:59'))).toBe(MatchStatusEnum.RUNNING)
    expect(resolveMatchStatus(window, new Date('2027-01-01T08:00:00'))).toBe(MatchStatusEnum.FINISHED)
  })

  it('已显式结束的记录保持已结束', () => {
    expect(
      resolveMatchStatus({ ...window, status: MatchStatusEnum.FINISHED }, new Date('2026-12-31T12:00:00'))
    ).toBe(MatchStatusEnum.FINISHED)
  })

  it('已显式开赛但未到结束时间仍为进行中，超过结束时间为已结束', () => {
    const started = { ...window, status: MatchStatusEnum.RUNNING }
    expect(resolveMatchStatus(started, new Date('2026-12-04T12:00:00'))).toBe(MatchStatusEnum.RUNNING)
    expect(resolveMatchStatus(started, new Date('2027-02-01T12:00:00'))).toBe(MatchStatusEnum.FINISHED)
  })

  it('时间缺失时回退到原始状态', () => {
    expect(
      resolveMatchStatus({ status: MatchStatusEnum.RUNNING, competitionStartFrom: null, competitionEndAt: null })
    ).toBe(MatchStatusEnum.RUNNING)
    expect(
      resolveMatchStatus({ status: MatchStatusEnum.NEW, competitionStartFrom: null, competitionEndAt: null })
    ).toBe(MatchStatusEnum.NEW)
  })
})

describe('MatchQueryService 宣传图回退', () => {
  const paginate = { perPage: 20, currentPage: 1 }
  const baseMatch = {
    id: 'match-1',
    name: '测试赛事',
    status: MatchStatusEnum.NEW,
    competitionStartFrom: new Date('2027-01-01T09:00:00'),
    competitionEndAt: new Date('2027-01-01T18:00:00'),
    createdAt: new Date('2026-12-01T09:00:00')
  }
  const season = {
    id: 'season-1',
    name: '测试赛季',
    logoPath: null,
    createdAt: new Date('2026-11-01T09:00:00')
  }

  function createService(match: Record<string, unknown>) {
    const matchQueryRepo = {
      getMatches: jest.fn().mockResolvedValue({
        data: [match],
        pagination: { total: 1, perPage: 20, currentPage: 1, lastPage: 1 }
      }),
      getMatchById: jest.fn().mockResolvedValue(match)
    }
    const service = new MatchQueryService(matchQueryRepo as any, {} as any)
    return service
  }

  it('赛事未设置宣传图时默认使用所属赛季的宣传图', async () => {
    const service = createService({
      ...baseMatch,
      visualPath: null,
      season: { ...season, visualPath: '/season.png' }
    })
    const result = await service.getMatches({}, paginate)
    expect(result.data[0].visual).toContain('/season.png')

    const detail = await service.getMatchById(baseMatch.id)
    expect(detail?.visual).toContain('/season.png')
  })

  it('赛事自身有宣传图时优先使用自身', async () => {
    const service = createService({
      ...baseMatch,
      visualPath: '/match.png',
      season: { ...season, visualPath: '/season.png' }
    })
    const result = await service.getMatches({}, paginate)
    expect(result.data[0].visual).toContain('/match.png')
  })

  it('赛事与赛季都未设置宣传图时为 null', async () => {
    const service = createService({
      ...baseMatch,
      visualPath: null,
      season: { ...season, visualPath: null }
    })
    const result = await service.getMatches({}, paginate)
    expect(result.data[0].visual).toBeNull()
  })
})
