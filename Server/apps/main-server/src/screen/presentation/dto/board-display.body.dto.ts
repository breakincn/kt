import { BoardDisplayCategoryEnum } from '../../../battle/type/board-display-category.enum'
import { BoardDisplayKindEnum } from '../../../battle/type/board-display-kind.enum'
import { BoardDisplayParamsDTO } from './board-display-params.dto'
import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsEnum, IsObject, IsOptional, ValidateNested } from 'class-validator'

export class BoardDisplayBodyDTO {
  @ApiProperty({ enum: BoardDisplayCategoryEnum })
  @IsEnum(BoardDisplayCategoryEnum)
  category: BoardDisplayCategoryEnum

  @ApiProperty({ enum: BoardDisplayKindEnum })
  @IsEnum(BoardDisplayKindEnum)
  kind: BoardDisplayKindEnum

  @ApiProperty({ required: false, type: BoardDisplayParamsDTO })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => BoardDisplayParamsDTO)
  params?: BoardDisplayParamsDTO
}
