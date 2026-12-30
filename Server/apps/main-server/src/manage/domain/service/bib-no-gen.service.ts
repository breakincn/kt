import { BibNoSpec } from '../model/bib-number-spec.vo'
import { BibNo } from '../model/bib-number.vo'
import { Injectable } from '@nestjs/common'

@Injectable()
export class BibNoGenService {
  constructor() {}

  public gen(bibNoSpec: BibNoSpec, usedNumbers: number[], count: number) {
    const numStart = bibNoSpec.startNo
    const numEnd = bibNoSpec.endNo
    // gen random from start to end
    const randomNumbers: number[] = []
    while (randomNumbers.length < count) {
      const randomNum = Math.floor(Math.random() * (numEnd - numStart + 1)) + numStart
      if (!usedNumbers.includes(randomNum) && !randomNumbers.includes(randomNum)) {
        randomNumbers.push(randomNum)
      }
    }
    return randomNumbers.map((number) => {
      const noStr = `${bibNoSpec.prefix || ''}${number.toString().padStart(numEnd.toString().length, '0')}${bibNoSpec.suffix || ''}`
      return new BibNo(noStr)
    })
  }
}
