import { ParticipantFactory } from '../../../battle/domain/factory/participant.factory'
import { Participant, ParticipantTypeEnum } from '../../../battle/domain/model/participant.entity'
import { ParticipantRepo } from '../../../battle/domain/repo/participant.repo'
import { AthleteFactory } from '../../../manage/domain/factory/athlete.factory'
import { Athlete } from '../../../manage/domain/model/athlete.entity'
import { AthleteRepo } from '../../../manage/domain/port/athlete.repo'
import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Inject } from '@nestjs/common'
import { Job } from 'bullmq'
import exceljs, { CellValue } from 'exceljs'
import _ from 'lodash'

@Processor('import_excel_queue')
export class ImportAthletesProcessor extends WorkerHost {
  constructor(
    @Inject(AthleteRepo) private readonly athleteRepo: AthleteRepo,
    @Inject(ParticipantRepo) private readonly participantRepo: ParticipantRepo
  ) {
    super()
  }

  async process(job: Job<{ eventId: string; file: Express.Multer.File }>) {
    const workbook = await this.loadFile(job.data.file)
    const worksheet = this.getWorksheet(workbook, 1)
    const titleRow = this.validateTitle(worksheet)
    const columnMapper = this.columnIndexMapper(titleRow, this.availableColumnMapper())
    const athletes: Athlete[] = []
    const participants: Participant[] = []

    worksheet.eachRow((row, rowIndex) => {
      if (rowIndex !== 1) {
        const [athlete, participant] = this.generate(job.data.eventId, row, columnMapper)
        athletes.push(athlete)
        participants.push(participant)
      }
    })
    await this.athleteRepo.saveM(athletes)
    await this.participantRepo.save(participants)
  }

  private generate(eventId: string, row: exceljs.Row, columnMapper: any): [Athlete, Participant] {
    const athlete = AthleteFactory.create({
      id: null,
      nickname: row.getCell(columnMapper.nickname).text,
      clubName: row.getCell(columnMapper.clubName).text,
      country: row.getCell(columnMapper.country).text,
      userId: null,
      artPhotoUrlOrPath: null
    })
    const participant = ParticipantFactory.create({
      id: null,
      eventId,
      representId: athlete.id.value,
      athletes: [athlete],
      bibNo: row.getCell(columnMapper.bibNo).text,
      initialRank: null,
      isExempt: false,
      name: athlete.nickname!.content,
      type: ParticipantTypeEnum.INDIVIDUAL
    })

    return [athlete, participant]
  }

  private async loadFile(file: Express.Multer.File) {
    const workbook = new exceljs.Workbook()
    await workbook.xlsx.readFile(file.path)
    return workbook
  }

  private getWorksheet(workbook: exceljs.Workbook, indexOrName?: number | string | undefined) {
    const worksheet = workbook.getWorksheet(indexOrName)
    if (!worksheet) throw new Error('Worksheet not found')
    return worksheet
  }

  private availableColumnMapper() {
    return {
      nickname: 'nickname',
      clubName: 'clubName',
      country: 'country',
      bibNo: 'bibNo'
    }
  }

  private validateTitle(worksheet: exceljs.Worksheet) {
    const titleCells = worksheet.getRow(1).values as CellValue[]
    const titles = _.compact(titleCells.map((c) => c?.toString()))
    if (!_.isEqual(titles.sort(), Object.values(this.availableColumnMapper()).sort())) throw new Error('Invalid title')
    return titleCells
  }

  private columnIndexMapper(titleRow: CellValue[], columnMapper: any) {
    const result = _.map(columnMapper, (value, key) => {
      const index = titleRow.findIndex((c) => c === value)
      return { [key]: index }
    })
    return _.merge({}, ...result)
  }
}
