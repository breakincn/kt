export const FormatQueryRepo = Symbol('FormatQueryRepo')

export interface FormatQueryRepo {
  getFormatByEventId(eventId: string): Promise<any>
  getPhasesByFormatId(formatId: string): Promise<any>
}
