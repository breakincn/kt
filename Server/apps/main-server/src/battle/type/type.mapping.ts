import { GradeTypeEnum } from './grade-type.enum'

type GradeDTO = {
  type: GradeTypeEnum
  dimensions: {
    name: string
    value: number
  }[]
}

export type SelectionSchemaDTO = {
  promotion: number
  onFloor: number
  grade: GradeDTO
}

export type QualificationSchemaDTO = {
  promotion: number
  rounds: number
  grade: GradeDTO
}

export type RoundRobinSchemaDTO = {
  grade: GradeDTO
}

export type KnockoutSchemaDTO = {
  grade: GradeDTO
  steps: {
    rounds: number
  }[]
}

export type SchemaDTO = SelectionSchemaDTO | QualificationSchemaDTO | RoundRobinSchemaDTO | KnockoutSchemaDTO
