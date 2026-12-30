import { GenderEnum } from '../../../shared/types/gender.enum'
import { TransformDateStrToDate } from '../../../shared/utils/validate-and-translate/date-str-to-date.decorator'
import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { InputFieldEnum } from '../../types/input-field.enum'
import { PaymentTypeEnum } from '../../types/payment-type.enum'
import { UploadFieldEnum } from '../../types/upload-field.enum'
import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsString,
  ValidateNested
} from 'class-validator'

class birthdayRequirementDTO {
  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @TransformDateStrToDate()
  startFrom: Date | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @TransformDateStrToDate()
  endAt: Date | null
}

class TeamMemberAmountRequirementDTO {
  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  min: number

  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  max: number
}

class RequirementDTO {
  @ApiProperty({ type: birthdayRequirementDTO, nullable: true })
  @IsNullable()
  @IsObject()
  @ValidateNested()
  @Type(() => birthdayRequirementDTO)
  birthdayRequirement: birthdayRequirementDTO | null

  @ApiProperty({ type: TeamMemberAmountRequirementDTO, nullable: true })
  @IsNullable()
  @IsObject()
  @ValidateNested()
  @Type(() => TeamMemberAmountRequirementDTO)
  teamMemberAmountRequirement: TeamMemberAmountRequirementDTO | null

  @ApiProperty({ enum: GenderEnum, nullable: true })
  @IsNullable()
  @IsEnum(GenderEnum)
  genderRequirement: GenderEnum | null
}

class PaymentDTO {
  @ApiProperty({ enum: PaymentTypeEnum })
  @IsNotEmpty()
  @IsEnum(PaymentTypeEnum)
  paymentType: PaymentTypeEnum

  @ApiProperty({ type: Number, nullable: true })
  @IsNullable()
  @IsNumber()
  fee: number | null
}

class RegistrationDateSpanDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @TransformDateStrToDate()
  startFrom: Date

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @TransformDateStrToDate()
  endAt: Date
}

class CheckInDateSpanDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @TransformDateStrToDate()
  startFrom: Date

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @TransformDateStrToDate()
  endAt: Date
}

export class CreateActivityBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  eventId: string

  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  maxNumOfApps: number

  @ApiProperty({ type: RequirementDTO })
  @IsNotEmpty()
  @IsObject()
  @ValidateNested()
  @Type(() => RequirementDTO)
  requirement: RequirementDTO

  @ApiProperty({ type: RegistrationDateSpanDTO })
  @IsNotEmpty()
  @IsObject()
  @ValidateNested()
  @Type(() => RegistrationDateSpanDTO)
  registrationDateSpan: RegistrationDateSpanDTO

  @ApiProperty({ type: CheckInDateSpanDTO, nullable: true })
  @IsNullable()
  @IsObject()
  @ValidateNested()
  @Type(() => CheckInDateSpanDTO)
  checkInDateSpan: CheckInDateSpanDTO | null

  @ApiProperty({ enum: InputFieldEnum, isArray: true })
  @IsNotEmpty()
  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(InputFieldEnum, { each: true })
  inputFields: InputFieldEnum[]

  @ApiProperty({ enum: UploadFieldEnum, isArray: true })
  @IsNotEmpty()
  @IsArray()
  @IsEnum(UploadFieldEnum, { each: true })
  uploadFields: UploadFieldEnum[]

  @ApiProperty({ type: PaymentDTO })
  @IsNotEmpty()
  @IsObject()
  @ValidateNested()
  @Type(() => PaymentDTO)
  payment: PaymentDTO

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  remark: string | null
}
