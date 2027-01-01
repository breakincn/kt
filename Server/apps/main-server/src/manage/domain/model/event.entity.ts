import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { DanceStyleEnum } from '../../types/dance-style.enum'
import { EventStatusEnum } from '../../types/event-status.enum'
import { EventTypeEnum } from '../../types/event-type.enum'
import { BibNoSpec } from './bib-number-spec.vo'
import { EventStatus } from './enum-type-vo/event-status.vo'
import { EventType } from './enum-type-vo/event-type.vo'
import { Style } from './enum-type-vo/style.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Event extends AggregateRoot {
  private _id: ID
  private _name: Text
  private _style: Style
  private _status: EventStatus
  private _bibNoSpec: BibNoSpec
  private _type: EventType
  private _matchId: ID
  private _tenantId: ID

  constructor(props: {
    id: ID
    name: Text
    style: Style
    status: EventStatus
    bibNoSpec: BibNoSpec
    type: EventType
    matchId: ID
    tenantId: ID
  }) {
    super()
    this._id = props.id
    this._name = props.name
    this._type = props.type
    this._status = props.status
    this._matchId = props.matchId
    this._tenantId = props.tenantId
    this._style = props.style
    this._bibNoSpec = props.bibNoSpec
  }

  get id() {
    return this._id
  }

  get status() {
    return this._status
  }

  setRunning() {
    if (this.isFinished()) throw new Error('Event is already finished')
    this._status = new EventStatus(EventStatusEnum.RUNNING)
  }

  get name() {
    return this._name
  }

  get type() {
    return this._type
  }

  get matchId() {
    return this._matchId
  }

  get tenantId() {
    return this._tenantId
  }

  get style() {
    return this._style
  }

  get bibNoSpec() {
    return this._bibNoSpec
  }

  changeNameTo(name: string) {
    this._name = new Text(name)
  }

  changeTypeTo(typeName: string) {
    this.assertEditableStructure()
    this._type = new EventType(typeName)
  }

  changeStyleTo(styleName: DanceStyleEnum) {
    this.assertEditableStructure()
    this._style = new Style(styleName)
  }

  changeBibNoSpecTo(spec: { prefix: string | null; suffix: string | null; startNo: number; endNo: number }) {
    this.assertEditableStructure()
    this._bibNoSpec = new BibNoSpec(spec.startNo, spec.endNo, spec.prefix, spec.suffix)
  }

  /**
   * 类型 / 舞种 / 号码牌规则会影响已报名选手与已生成的场次，
   * 因此只有「未开始」的项目允许改；名称随时可改。
   */
  private assertEditableStructure() {
    if (!this.isNew()) throw new Error('项目已开始或已结束，不能修改类型、舞种与号码牌规则')
  }

  isPersonal() {
    return this.type.name === EventTypeEnum.SINGLE
  }

  isNew() {
    return this.status.name === EventStatusEnum.NEW
  }

  isFinished() {
    return this.status.name === EventStatusEnum.FINISHED
  }
}
