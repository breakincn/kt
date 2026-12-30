import { Session } from './user/types/payload'
import 'express'

declare module 'express' {
  export interface Request {
    // session: Session
    session: Session
  }
}
