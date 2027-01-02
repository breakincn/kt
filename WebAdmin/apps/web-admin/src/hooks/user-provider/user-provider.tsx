import { Dispatch, createContext, useEffect, useReducer } from 'react'
import { UNAUTHORIZED_EVENT } from '../../apis/client'
import { clearQueryCache } from '../../utils/query-cache'
import { Action, State, initializer, userReducer } from './user-reducer'

export const UserContext = createContext<{
  user: State
  dispatch: Dispatch<Action>
}>({ user: null, dispatch: () => {} })

export const UserProvider = ({ children }: { children: JSX.Element }) => {
  const [user, dispatch] = useReducer(userReducer, null, initializer)

  useEffect(() => {
    localStorage.setItem('user', JSON.stringify(user))
    // 登录态变化（登录 / 登出 / 401 失效）时清掉下拉候选缓存，避免上一个账号的名称残留
    clearQueryCache()
  }, [user])

  useEffect(() => {
    // 令牌失效（401）时清掉本地登录态，路由会自动退回登录页
    const onUnauthorized = () => dispatch({ type: 'logout', payload: null })
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
  }, [])

  return <UserContext.Provider value={{ user, dispatch }}>{children}</UserContext.Provider>
}
