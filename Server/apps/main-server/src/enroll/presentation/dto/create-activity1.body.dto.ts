import { TransformDateStrToDate } from '../../../shared/utils/validate-and-translate/date-str-to-date.decorator'
import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsNotEmpty, IsObject, ValidateNested } from 'class-validator'

// class GenderRequirementDTO {
//   @ApiProperty({ enum: [RequirementTypeEnum.GENDER_REQUIREMENT], required: true })
//   type: RequirementTypeEnum.GENDER_REQUIREMENT

//   @ApiProperty({ enum: GenderEnum, required: true })
//   gender: GenderEnum
// }

// class BirthdayRangeRequirementDTO {
//   @ApiProperty({ enum: [RequirementTypeEnum.BIRTHDAY_RANGE_REQUIREMENT], required: true })
//   type: RequirementTypeEnum.BIRTHDAY_RANGE_REQUIREMENT

//   @ApiProperty({ type: String, required: true })
//   @IsDateString()
//   startFrom: string

//   @ApiProperty({ type: String, required: true })
//   @IsDateString()
//   endAt: string
// }

// class PaymentDTO {
//   @ApiProperty({ enum: PaymentTypeEnum, required: true })
//   paymentType: PaymentTypeEnum

//   @ApiProperty({ type: Number, required: true, nullable: true })
//   @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 0 })
//   fee: number | null
// }

// class PlayerNumberRangeDTO {
//   @ApiProperty({ type: String, required: true })
//   initialPlayerNumber: string

//   @ApiProperty({ type: String, required: true })
//   finalPlayerNumber: string
// }

// class SignInRuleDTO {
//   @ApiProperty({ type: Boolean, required: true })
//   isUsePlayerNumber: boolean

//   @ApiProperty({ type: Boolean, required: true })
//   isUseGenerator: boolean

//   @ApiProperty({ type: PlayerNumberRangeDTO, nullable: true, required: true })
//   playerNumberRange: PlayerNumberRangeDTO | null

//   @ApiProperty({ enum: AssignmentMethodEnum, nullable: true, required: true })
//   assignmentMethod: AssignmentMethodEnum | null
// }

// @ApiExtraModels(GenderRequirementDTO, BirthdayRangeRequirementDTO)
// export class CreateActivityReqDto {
// @ApiProperty({ type: Number, required: true, minimum: 1, maximum: 5000 })
// @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 0 })
// maxNumberOfApplications: number

// @ApiProperty({
//   type: 'array',
//   required: true,
//   items: {
//     oneOf: [
//       { $ref: getSchemaPath(GenderRequirementDTO) },
//       { $ref: getSchemaPath(BirthdayRangeRequirementDTO) }
//     ]
//   }
// })
// @IsArray()
// requirements: (GenderRequirementDTO | BirthdayRangeRequirementDTO)[]

// @ApiProperty({ enum: RequiredInputFieldNameEnum, isArray: true, required: true })
// requiredInputFields: RequiredInputFieldNameEnum[]

// @ApiProperty({ enum: RequiredUploadFieldNameEnum, isArray: true, required: true })
// requiredUploadFields: RequiredUploadFieldNameEnum[]

//   @ApiProperty({ type: Boolean, required: true })
//   isNeedCheckIn: boolean

// }

class RegistrationDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @TransformDateStrToDate()
  startFrom: Date

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @TransformDateStrToDate()
  endAt: Date
}

class CheckInDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @TransformDateStrToDate()
  startFrom: Date

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @TransformDateStrToDate()
  endAt: Date
}

export class CreateActivity1BodyDTO {
  @ApiProperty({ type: RegistrationDTO })
  @IsNotEmpty()
  @IsObject()
  @ValidateNested()
  @Type(() => RegistrationDTO)
  registration: RegistrationDTO

  @ApiProperty({ type: CheckInDTO, nullable: true })
  @IsNullable()
  @IsObject()
  @ValidateNested()
  @Type(() => CheckInDTO)
  checkIn: CheckInDTO | null
}
