import { customAlphabet } from 'nanoid'

export function nanoIdGenerator(numberOfDigits: number) {
  const alphabet = '123456789ABCDEFGHJKMNPQRSTUVWXYZ'
  const nanoid = customAlphabet(alphabet, numberOfDigits)
  const code = nanoid()
  return code
}
