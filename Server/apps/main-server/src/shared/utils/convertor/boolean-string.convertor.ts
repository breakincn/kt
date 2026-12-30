export function convertBooleanStringToBoolean(value: string): boolean {
  switch (value) {
    case 'true':
    case 'True':
    case 'TRUE':
      return true
    case 'false':
    case 'False':
    case 'FALSE':
      return false
    default:
      throw new Error('legal words are [true, false, True, False, TRUE, FALSE]')
  }
}
