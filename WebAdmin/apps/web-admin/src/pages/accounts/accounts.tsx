import { KeyOutlined, PlusOutlined, ReloadOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../../apis/client'
import type { SubAccount, SubRoleOption } from '../../apis/client'
import { SUB_ROLE_DESCRIPTIONS, SUB_ROLE_LABELS, errorText, formatDateTime, permissionLabel } from '../../utils/format'

type CreateFormValues = {
  username: string
  password: string
  nickname: string
  subRole: string
}

type ResetPasswordFormValues = {
  newPassword: string
  confirmPassword: string
}

export const AccountsPage = () => {
  const { message } = App.useApp()
  const [createForm] = Form.useForm<CreateFormValues>()
  const [resetForm] = Form.useForm<ResetPasswordFormValues>()
  const [roles, setRoles] = useState<SubRoleOption[]>([])
  const [items, setItems] = useState<SubAccount[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [createOpen, setCreateOpen] = useState(false)
  const [createSubRole, setCreateSubRole] = useState<string>()

  const [roleTarget, setRoleTarget] = useState<SubAccount | null>(null)
  const [roleValue, setRoleValue] = useState<string>()

  const [resetTarget, setResetTarget] = useState<SubAccount | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [subRoles, subAccounts] = await Promise.all([api.getSubRoles(), api.getSubAccounts()])
      setRoles(subRoles || [])
      setItems(subAccounts || [])
    } catch (err) {
      message.error(errorText(err, '加载子账号失败'))
    } finally {
      setLoading(false)
    }
  }, [message])

  useEffect(() => {
    load()
  }, [load])

  const permissionsOf = (subRole?: string) => roles.find((item) => item.subRole === subRole)?.permissions ?? []

  const openCreate = () => {
    createForm.resetFields()
    setCreateSubRole(undefined)
    setCreateOpen(true)
  }

  const onCreate = async () => {
    let values: CreateFormValues
    try {
      values = await createForm.validateFields()
    } catch {
      return
    }
    setSaving(true)
    try {
      await api.createSubAccount({
        username: values.username.trim(),
        password: values.password,
        nickname: values.nickname.trim(),
        subRole: values.subRole
      })
      message.success('子账号已创建')
      setCreateOpen(false)
      load()
    } catch (err) {
      message.error(errorText(err, '创建子账号失败'))
    } finally {
      setSaving(false)
    }
  }

  const onChangeSubRole = async () => {
    if (!roleTarget || !roleValue) return
    setSaving(true)
    try {
      await api.changeSubRole(roleTarget.userId, roleValue)
      message.success('子角色已更新')
      setRoleTarget(null)
      load()
    } catch (err) {
      message.error(errorText(err, '修改子角色失败'))
    } finally {
      setSaving(false)
    }
  }

  const onToggleStatus = async (record: SubAccount) => {
    const next = record.status === 'active' ? 'disabled' : 'active'
    try {
      await api.changeSubAccountStatus(record.userId, next)
      message.success(next === 'active' ? '子账号已启用' : '子账号已停用')
      load()
    } catch (err) {
      message.error(errorText(err, '修改状态失败'))
    }
  }

  const onResetPassword = async () => {
    if (!resetTarget) return
    let values: ResetPasswordFormValues
    try {
      values = await resetForm.validateFields()
    } catch {
      return
    }
    setSaving(true)
    try {
      await api.resetSubAccountPassword(resetTarget.userId, values.newPassword)
      message.success('密码已重置')
      setResetTarget(null)
      resetForm.resetFields()
    } catch (err) {
      message.error(errorText(err, '重置密码失败'))
    } finally {
      setSaving(false)
    }
  }

  const columns: ColumnsType<SubAccount> = [
    {
      title: '登录账号',
      dataIndex: 'username',
      key: 'username',
      render: (value?: string | null) => value || <Typography.Text type='secondary'>—</Typography.Text>
    },
    {
      title: '昵称',
      dataIndex: 'nickname',
      key: 'nickname',
      render: (value?: string | null) => value || <Typography.Text type='secondary'>—</Typography.Text>
    },
    {
      title: '角色',
      dataIndex: 'subRole',
      key: 'subRole',
      width: 140,
      render: (value: string | null, record) =>
        record.isOwner ? (
          <Tag color='gold'>主账号</Tag>
        ) : (
          <Tag color='blue'>{(value && SUB_ROLE_LABELS[value]) || value || '—'}</Tag>
        )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (value: string) =>
        value === 'active' ? <Tag color='success'>启用</Tag> : <Tag color='default'>已停用</Tag>
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (value?: string | null) => formatDateTime(value) || '—'
    },
    {
      title: '操作',
      key: 'actions',
      width: 240,
      fixed: 'right',
      render: (_, record) =>
        record.isOwner ? (
          <Typography.Text type='secondary'>主账号不可修改</Typography.Text>
        ) : (
          <Space>
            <Button
              type='link'
              size='small'
              icon={<SafetyCertificateOutlined />}
              onClick={() => {
                setRoleTarget(record)
                setRoleValue(record.subRole ?? undefined)
              }}
            >
              改子角色
            </Button>
            <Button
              type='link'
              size='small'
              icon={<KeyOutlined />}
              onClick={() => {
                resetForm.resetFields()
                setResetTarget(record)
              }}
            >
              重置密码
            </Button>
            <Popconfirm
              title={record.status === 'active' ? '停用该子账号' : '启用该子账号'}
              description={
                record.status === 'active'
                  ? '停用后该账号的所有操作会被立即拒绝，确定继续？'
                  : '启用后该账号恢复原有子角色权限，确定继续？'
              }
              okText={record.status === 'active' ? '停用' : '启用'}
              okButtonProps={{ danger: record.status === 'active' }}
              cancelText='取消'
              onConfirm={() => onToggleStatus(record)}
            >
              <Button type='link' size='small' danger={record.status === 'active'}>
                {record.status === 'active' ? '停用' : '启用'}
              </Button>
            </Popconfirm>
          </Space>
        )
    }
  ]

  return (
    <>
      <Card
        title='账号与权限'
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => load()} loading={loading}>
              刷新
            </Button>
            <Button type='primary' icon={<PlusOutlined />} onClick={openCreate}>
              新建子账号
            </Button>
          </Space>
        }
      >
        <Alert
          type='info'
          showIcon
          style={{ marginBottom: 16 }}
          message='主账号拥有全部权限且不可修改；子账号只能操作本租户下的全部赛事，具体能做什么由子角色决定'
        />
        <Table<SubAccount>
          rowKey='userId'
          columns={columns}
          dataSource={items}
          loading={loading}
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 20, showTotal: (count) => `共 ${count} 个账号` }}
        />
      </Card>

      <Modal
        title='新建子账号'
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={onCreate}
        okText='创建'
        cancelText='取消'
        confirmLoading={saving}
        destroyOnClose
      >
        <Form form={createForm} layout='vertical' preserve={false}>
          <Form.Item
            label='登录账号'
            name='username'
            rules={[
              { required: true, message: '请输入登录账号' },
              { max: 60, message: '登录账号不能超过 60 个字符' }
            ]}
          >
            <Input placeholder='如 staff01' autoComplete='off' />
          </Form.Item>
          <Form.Item
            label='初始密码'
            name='password'
            rules={[{ required: true, message: '请输入初始密码' }]}
          >
            <Input.Password placeholder='至少 6 位' autoComplete='new-password' />
          </Form.Item>
          <Form.Item
            label='昵称'
            name='nickname'
            rules={[{ required: true, message: '请输入昵称' }]}
          >
            <Input placeholder='如 报名审核小王' />
          </Form.Item>
          <Form.Item label='子角色' name='subRole' rules={[{ required: true, message: '请选择子角色' }]}>
            <Select
              placeholder='选择子角色'
              onChange={(value) => setCreateSubRole(value)}
              options={roles.map((item) => ({
                value: item.subRole,
                label: SUB_ROLE_LABELS[item.subRole] || item.subRole
              }))}
            />
          </Form.Item>
          {createSubRole ? (
            <div>
              <Typography.Text type='secondary'>{SUB_ROLE_DESCRIPTIONS[createSubRole]}</Typography.Text>
              <div style={{ marginTop: 8 }}>
                {permissionsOf(createSubRole).map((code) => (
                  <Tag key={code} style={{ marginBottom: 4 }}>
                    {permissionLabel(code)}
                  </Tag>
                ))}
              </div>
            </div>
          ) : null}
        </Form>
      </Modal>

      <Modal
        title={`修改子角色 · ${roleTarget?.username || ''}`}
        open={Boolean(roleTarget)}
        onCancel={() => setRoleTarget(null)}
        onOk={onChangeSubRole}
        okText='保存'
        cancelText='取消'
        confirmLoading={saving}
        destroyOnClose
      >
        <Select
          style={{ width: '100%' }}
          value={roleValue}
          onChange={(value) => setRoleValue(value)}
          options={roles.map((item) => ({
            value: item.subRole,
            label: SUB_ROLE_LABELS[item.subRole] || item.subRole
          }))}
        />
        {roleValue ? (
          <div style={{ marginTop: 12 }}>
            <Typography.Text type='secondary'>{SUB_ROLE_DESCRIPTIONS[roleValue]}</Typography.Text>
            <div style={{ marginTop: 8 }}>
              {permissionsOf(roleValue).map((code) => (
                <Tag key={code} style={{ marginBottom: 4 }}>
                  {permissionLabel(code)}
                </Tag>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        title={`重置密码 · ${resetTarget?.username || ''}`}
        open={Boolean(resetTarget)}
        onCancel={() => setResetTarget(null)}
        onOk={onResetPassword}
        okText='重置'
        cancelText='取消'
        confirmLoading={saving}
        destroyOnClose
      >
        <Form form={resetForm} layout='vertical' preserve={false}>
          <Form.Item
            label='新密码'
            name='newPassword'
            rules={[
              { required: true, message: '请输入新密码' },
              { min: 6, message: '密码至少 6 位' }
            ]}
          >
            <Input.Password autoComplete='new-password' />
          </Form.Item>
          <Form.Item
            label='确认新密码'
            name='confirmPassword'
            dependencies={['newPassword']}
            rules={[
              { required: true, message: '请再次输入新密码' },
              ({ getFieldValue }) => ({
                validator(_, value: string) {
                  if (!value || getFieldValue('newPassword') === value) return Promise.resolve()
                  return Promise.reject(new Error('两次输入的密码不一致'))
                }
              })
            ]}
          >
            <Input.Password autoComplete='new-password' />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
