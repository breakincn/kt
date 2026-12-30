import { Photo } from '../../../shared/ddd/value-objects/photo.vo'

export class Avatar extends Photo {
  constructor(url: string) {
    super(url)
  }
}
