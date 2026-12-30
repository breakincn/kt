import { StyleProvider } from '@ant-design/cssinjs'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

dayjs.locale('zh-cn')

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {/* hashPriority='high'：避免 Tailwind preflight 的 [type='submit'] 等复位规则盖掉 antd 按钮底色 */}
    <StyleProvider hashPriority='high'>
      <App />
    </StyleProvider>
  </React.StrictMode>
)
