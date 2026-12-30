import { Photo } from '../../shared/ddd/value-objects/photo.vo'
import { CardQueryRepo } from './card-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class CardQueryService {
  constructor(@Inject(CardQueryRepo) private readonly cardQueryRepo: CardQueryRepo) {}

  public async getCardOfUser(userId: string) {
    const card = await this.cardQueryRepo.getCardByUserId(userId)
    if (card?.idCardPhoto) card.idCardPhoto = card.idCardPhoto.map((p: any) => Photo.fullUrl(p))
    if (card?.insurance) card.insurance = card.insurance.map((p: any) => Photo.fullUrl(p))
    if (card?.createdAt) delete card.createdAt
    if (card?.updatedAt) delete card.updatedAt
    return card
  }
}
