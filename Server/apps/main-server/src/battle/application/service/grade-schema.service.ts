import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { GradeSchemaFactory } from '../../domain/factory/grade-schema.factory'
import { Dimension } from '../../domain/model/grade-schema/dimension.vo'
import { GradeType } from '../../domain/model/grade-schema/grade-type.vo'
import { GradeSchemaRepo } from '../../domain/repo/grade-schema.repo'
import { GradeTypeEnum } from '../../type/grade-type.enum'
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common'

@Injectable()
export class GradeSchemaService {
  constructor(
    @Inject(GradeSchemaRepo) private readonly gradeSchemaRepo: GradeSchemaRepo,
    private readonly gradeSchemaFactory: GradeSchemaFactory
  ) {}

  public async create(
    tenantId: string,
    name: string,
    type: GradeTypeEnum,
    dimensions: { name: string; value: number }[]
  ) {
    try {
      const gradeSchema = this.gradeSchemaFactory.create(name, type, dimensions, tenantId)
      await this.gradeSchemaRepo.save(gradeSchema)
    } catch (error) {
      // 领域层用普通 Error 表达「维度数量 / 总分不合法」，这里翻译成可读的 400
      throw new BadRequestException(this.toReadableMessage(error, '评分标准不合法'))
    }
  }

  public async update(
    tenantId: string,
    id: string,
    name: string,
    type: GradeTypeEnum,
    dimensions: { name: string; value: number }[]
  ) {
    const gradeSchema = await this.gradeSchemaRepo.getGradeSchemaByIdAndTenantId(id, tenantId)
    if (!gradeSchema) throw new NotFoundException('评分标准不存在或无权访问')
    try {
      gradeSchema.name = new Text(name)
      gradeSchema.type = new GradeType(type)
      gradeSchema.dimensions = dimensions.map((d) => new Dimension(d.name, d.value))
    } catch (error) {
      throw new BadRequestException(this.toReadableMessage(error, '评分标准不合法'))
    }
    await this.gradeSchemaRepo.save(gradeSchema)
  }

  public async delete(tenantId: string, id: string) {
    const gradeSchema = await this.gradeSchemaRepo.getGradeSchemaByIdAndTenantId(id, tenantId)
    if (!gradeSchema) throw new NotFoundException('评分标准不存在或无权访问')
    await this.gradeSchemaRepo.delete(gradeSchema)
  }

  private toReadableMessage(error: unknown, fallback: string): string {
    const message = error instanceof Error ? error.message : ''
    if (message === 'Invalid grade dimensions') return '评分维度需为 1~5 个，且各项分值之和必须等于 100'
    if (message === 'Invalid dimension type') return '评分类型只能是百分比（percentage）或投票（vote）'
    return message || fallback
  }
}
