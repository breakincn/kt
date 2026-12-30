import { CodePassport } from '../model/code-passport.entity'

export const CodePassportRepo = Symbol('CodePassportRepo')

export interface CodePassportRepo {
  getPassportByCode(code: string): Promise<CodePassport | undefined>
  save(passport: CodePassport): Promise<void>
  isCodeUnique(code: string): Promise<boolean>
}
