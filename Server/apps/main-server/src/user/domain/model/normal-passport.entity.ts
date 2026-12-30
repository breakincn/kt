import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Phone } from '../../../shared/ddd/value-objects/phone.vo'
import { Email } from './email.vo'
import { HashedPassword } from './password-hash.vo'
import { Username } from './username.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class NormalPassport extends AggregateRoot {
  private _username: Username
  private _email: Email | null
  private _phone: Phone | null
  private _password: HashedPassword
  private _userId: ID

  constructor(props: {
    username: Username
    email: Email | null
    phone: Phone | null
    passwordHashed: HashedPassword
    userId: ID
  }) {
    super()
    this._username = props.username
    this._email = props.email
    this._phone = props.phone
    this._password = props.passwordHashed
    this._userId = props.userId
  }

  get username(): Username {
    return this._username
  }

  setUsername(username: Username) {
    this._username = username
  }

  get email(): Email | null {
    return this._email
  }

  get phone(): Phone | null {
    return this._phone
  }

  get password(): HashedPassword {
    return this._password
  }

  setPassword(password: HashedPassword) {
    this._password = password
  }

  get userId(): ID {
    return this._userId
  }

  isPasswordMatch(password: string): boolean {
    return this._password.equals(HashedPassword.fromPlainPassword(password))
  }
}
