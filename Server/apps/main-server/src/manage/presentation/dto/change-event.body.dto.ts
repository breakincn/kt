import { DanceStyleEnum } from '../../types/dance-style.enum'
import { EventTypeEnum } from '../../types/event-type.enum'
import { ApiProperty } from '@nestjs/swagger'
import { IsEnum, IsNotEmpty, IsString } from 'class-validator'

export class ChangeEventNameBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string
}

export class ChangeEventTypeBodyDTO {
  @ApiProperty({ enum: EventTypeEnum })
  @IsNotEmpty()
  @IsEnum(EventTypeEnum)
  type: EventTypeEnum
}

export class ChangeEventStyleBodyDTO {
  @ApiProperty({ enum: DanceStyleEnum })
  @IsNotEmpty()
  @IsEnum(DanceStyleEnum)
  style: DanceStyleEnum
}
