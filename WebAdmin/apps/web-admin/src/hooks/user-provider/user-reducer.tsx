import { Reducer } from 'react'

type Payload = {
  userId: string
  role: string
  accessToken: string
  tenantId?: string | null
  account?: string
  isOwner?: boolean
  subRole?: string | null
  permissions?: string[]
}

export type State = Payload | undefined | null

export type Action = {
  type: 'login' | 'logout'
  payload: Payload | null
}

export const initializer = (initialValue = null) => {
  const user = localStorage.getItem('user')
  return user ? JSON.parse(user) : initialValue
}

export const userReducer: Reducer<State, Action> = (_state, action) => {
  switch (action.type) {
    case 'login':
      return action.payload
    case 'logout':
      return null
  }
}
