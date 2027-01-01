import { LockOutlined, SettingOutlined, UserOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Form, Input, Space, Typography, message } from 'antd'
import { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ktjwLogo from '../../assets/ktjw-logo.png'
import { getApiHost, getDefaultApiHost, setApiHost } from '../../apis/api-host'
import { api } from '../../apis/client'
import { ThemeToggle } from '../../components/theme-toggle'
import { UserContext } from '../../hooks/user-provider/user-provider'
import { ROLE_LABELS } from '../../utils/format'

type LoginFormValues = {
  account: string
  password: string
  apiHost?: string
}

export const Login = () => {
  const [form] = Form.useForm<LoginFormValues>()
  const navigate = useNavigate()
  const { user, dispatch } = useContext(UserContext)
  const [loading, setLoading] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [showHost, setShowHost] = useState(() => !getApiHost())
  const [currentHost, setCurrentHost] = useState(() => getApiHost())
  const defaultHost = getDefaultApiHost()
  const [messageApi, contextHolder] = message.useMessage()

  useEffect(() => {
    if (user) navigate('/', { replace: true })
  }, [user, navigate])

  const onFinish = async (values: LoginFormValues) => {
    setErrorText('')
    // 后端地址输入框未展开时表单里没有该字段，此时沿用已保存的地址，不能当成空值清掉
    const host = showHost ? setApiHost(values.apiHost || '') : getApiHost()
    if (!host) {
      setShowHost(true)
      setErrorText('请先填写后端地址（微信云托管公网域名）')
      return
    }
    setLoading(true)
    try {
      const result = await api.signIn(values.account.trim(), values.password)
      if (result.role !== 'tenantAdmin') {
        setErrorText(
          `该账号角色为「${ROLE_LABELS[result.role] || result.role}」，管理后台仅限租户管理员登录`
        )
        return
      }
      dispatch({
        type: 'login',
        payload: {
          userId: result.userId,
          role: result.role,
          accessToken: result.accessToken,
          tenantId: result.tenantId ?? null,
          account: values.account.trim(),
          isOwner: result.isOwner ?? false,
          subRole: result.subRole ?? null,
          permissions: result.permissions ?? []
        }
      })
      messageApi.success('登录成功')
      navigate('/', { replace: true })
    } catch (err) {
      setErrorText(err instanceof Error && err.message ? err.message : '登录失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='login-page min-h-screen flex items-center justify-center px-4'>
      {contextHolder}
      <ThemeToggle style={{ position: 'fixed', top: 16, right: 16 }} />
      <Card style={{ width: 420, maxWidth: '100%' }}>
        <div className='flex flex-col items-center mb-6'>
          <img src={ktjwLogo} alt='logo' style={{ width: 56, height: 56 }} />
          <Typography.Title level={4} style={{ marginTop: 16, marginBottom: 4 }}>
            开跳街舞赛事系统
          </Typography.Title>
          <Typography.Text type='secondary'>管理后台 · 赛季与赛事</Typography.Text>
        </div>

        {errorText ? <Alert type='error' showIcon message={errorText} style={{ marginBottom: 24 }} /> : null}

        <Form
          form={form}
          layout='vertical'
          initialValues={{ apiHost: getApiHost() }}
          onFinish={onFinish}
          requiredMark={false}
        >
          <Form.Item
            label='账号'
            name='account'
            rules={[{ required: true, message: '请输入账号' }]}
          >
            <Input size='large' prefix={<UserOutlined />} placeholder='租户管理员账号' autoComplete='username' />
          </Form.Item>
          <Form.Item
            label='密码'
            name='password'
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              size='large'
              prefix={<LockOutlined />}
              placeholder='密码'
              autoComplete='current-password'
            />
          </Form.Item>

          {showHost ? (
            <Form.Item
              label='后端地址'
              name='apiHost'
              extra='微信云托管 thunderbolt-server 的公网域名，例如 https://xxx.sh.run.tcloudbase.com'
              rules={[{ required: true, message: '请填写后端地址' }]}
            >
              <Input placeholder='https://你的云托管公网域名' />
            </Form.Item>
          ) : (
            <div className='flex items-center justify-between mb-3'>
              <Typography.Text type='secondary' style={{ fontSize: 12 }} ellipsis>
                后端：{getApiHost()}
              </Typography.Text>
              <Space size={4}>
                {defaultHost && currentHost !== defaultHost ? (
                  <Button
                    type='link'
                    size='small'
                    onClick={() => {
                      setApiHost(defaultHost)
                      form.setFieldValue('apiHost', defaultHost)
                      setCurrentHost(defaultHost)
                    }}
                  >
                    恢复默认
                  </Button>
                ) : null}
                <Button type='link' size='small' icon={<SettingOutlined />} onClick={() => setShowHost(true)}>
                  修改后端地址
                </Button>
              </Space>
            </div>
          )}

          <Button type='primary' htmlType='submit' size='large' block loading={loading}>
            登录
          </Button>
        </Form>
      </Card>
    </div>
  )
}
