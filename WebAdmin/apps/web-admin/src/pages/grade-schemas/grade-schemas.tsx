import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { Alert, App, Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../../apis/client'
import type { GradeSchema, GradeType, SaveGradeSchemaPayload } from '../../apis/client'
import { PermissionGate } from '../../hooks/permission/permission'
import { GRADE_TYPE_LABELS, errorText, gradeTypeLabel } from '../../utils/format'

const MAX_DIMENSIONS = 5

type GradeSchemaFormValues = {
  name: string
  type: GradeType
  dimensions: { name: string; value: number }[]
}

const TYPE_OPTIONS = Object.entries(GRADE_TYPE_LABELS).map(([value, label]) => ({ value, label }))

export const GradeSchemasPage = () => {
  const { message } = App.useApp()
  const [form] = Form.useForm<GradeSchemaFormValues>()
  const [items, setItems] = useState<GradeSchema[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<GradeSchema | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getGradeSchemas()
      setItems(res || [])
    } catch (err) {
      message.error(errorText(err, '加载评分标准失败'))
    } finally {
      setLoading(false)
    }
  }, [message])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({
      type: 'percentage',
      dimensions: [
        { name: '技术', value: 60 },
        { name: '音乐性', value: 40 }
      ]
    })
    setOpen(true)
  }

  const openEdit = (record: GradeSchema) => {
    setEditing(record)
    form.resetFields()
    form.setFieldsValue({
      name: record.name || '',
      type: (record.type as GradeType) || 'percentage',
      dimensions: (record.dimensions || []).map((dimension) => ({ name: dimension.name, value: dimension.value }))
    })
    setOpen(true)
  }

  const onSave = async () => {
    let values: GradeSchemaFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    const dimensions = (values.dimensions || []).map((dimension) => ({
      name: dimension.name.trim(),
      value: Number(dimension.value)
    }))
    const total = dimensions.reduce((sum, dimension) => sum + dimension.value, 0)
    if (total !== 100) {
      message.error(`各维度分值之和必须等于 100，当前为 ${total}`)
      return
    }
    const payload: SaveGradeSchemaPayload = {
      name: values.name.trim(),
      type: values.type,
      dimensions
    }
    setSaving(true)
    try {
      if (editing) {
        await api.updateGradeSchema(editing.id, payload)
        message.success('评分标准已更新')
      } else {
        await api.createGradeSchema(payload)
        message.success('评分标准已创建')
      }
      setOpen(false)
      form.resetFields()
      load()
    } catch (err) {
      message.error(errorText(err, editing ? '更新评分标准失败' : '创建评分标准失败'))
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async (record: GradeSchema) => {
    try {
      await api.deleteGradeSchema(record.id)
      message.success('评分标准已删除')
      load()
    } catch (err) {
      message.error(errorText(err, '删除评分标准失败'))
    }
  }

  const columns: ColumnsType<GradeSchema> = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (value: string) => <Typography.Text strong>{value || '未命名'}</Typography.Text>
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 140,
      render: (value?: string) => <Tag color={value === 'vote' ? 'purple' : 'blue'}>{gradeTypeLabel(value)}</Tag>
    },
    {
      title: '评分维度',
      key: 'dimensions',
      render: (_, record) =>
        (record.dimensions || []).length > 0 ? (
          <Space wrap>
            {(record.dimensions || []).map((dimension, index) => (
              <Tag key={`${dimension.name}-${index}`}>
                {dimension.name}：{dimension.value}
              </Tag>
            ))}
          </Space>
        ) : (
          <Typography.Text type='secondary'>—</Typography.Text>
        )
    },
    {
      title: '操作',
      key: 'actions',
      width: 160,
      fixed: 'right',
      render: (_, record) => (
        <PermissionGate code='grade-schema:write'>
          <Space>
            <Button type='link' size='small' icon={<EditOutlined />} onClick={() => openEdit(record)}>
              编辑
            </Button>
            <Popconfirm
              title='删除该评分标准'
              description='已被赛制引用的评分标准删除后，相关赛制的评分配置会失效，确定继续？'
              okText='删除'
              okButtonProps={{ danger: true }}
              cancelText='取消'
              onConfirm={() => onDelete(record)}
            >
              <Button type='link' size='small' danger icon={<DeleteOutlined />}>
                删除
              </Button>
            </Popconfirm>
          </Space>
        </PermissionGate>
      )
    }
  ]

  return (
    <>
      <Card
        title='评分标准'
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>
              刷新
            </Button>
            <PermissionGate code='grade-schema:write'>
              <Button type='primary' icon={<PlusOutlined />} onClick={openCreate}>
                新建评分标准
              </Button>
            </PermissionGate>
          </Space>
        }
      >
        <Alert
          type='info'
          showIcon
          style={{ marginBottom: 16 }}
          message='评分标准在「赛制编排」里被各个阶段引用；每个标准需要 1~5 个维度，且维度分值之和必须等于 100'
        />
        <Table<GradeSchema>
          rowKey='id'
          columns={columns}
          dataSource={items}
          loading={loading}
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 20, showTotal: (count) => `共 ${count} 个评分标准` }}
        />
      </Card>

      <Modal
        title={editing ? '编辑评分标准' : '新建评分标准'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={onSave}
        okText={editing ? '保存修改' : '创建'}
        cancelText='取消'
        confirmLoading={saving}
        destroyOnClose
        width={640}
      >
        <Form form={form} layout='vertical' preserve={false}>
          <Form.Item
            label='名称'
            name='name'
            rules={[
              { required: true, message: '请输入评分标准名称' },
              { max: 60, message: '名称不能超过 60 个字符' }
            ]}
          >
            <Input placeholder='如 决赛三位裁判打分' allowClear />
          </Form.Item>
          <Form.Item label='类型' name='type' rules={[{ required: true, message: '请选择类型' }]}>
            <Select options={TYPE_OPTIONS} />
          </Form.Item>
          <Form.List
            name='dimensions'
            rules={[
              {
                validator: async (_, dimensions: GradeSchemaFormValues['dimensions'] | undefined) => {
                  if (!dimensions || dimensions.length < 1) throw new Error('至少需要 1 个评分维度')
                  if (dimensions.length > MAX_DIMENSIONS) throw new Error(`最多只能有 ${MAX_DIMENSIONS} 个评分维度`)
                }
              }
            ]}
          >
            {(fields, { add, remove }, { errors }) => (
              <>
                <Typography.Text strong>评分维度</Typography.Text>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} align='baseline' style={{ display: 'flex', marginTop: 8 }}>
                    <Form.Item
                      {...restField}
                      name={[name, 'name']}
                      rules={[{ required: true, message: '请输入维度名称' }]}
                      style={{ marginBottom: 8 }}
                    >
                      <Input placeholder='维度名称，如 技术' style={{ width: 220 }} />
                    </Form.Item>
                    <Form.Item
                      {...restField}
                      name={[name, 'value']}
                      rules={[{ required: true, message: '请输入分值' }]}
                      style={{ marginBottom: 8 }}
                    >
                      <InputNumber min={1} max={100} precision={0} placeholder='分值' style={{ width: 120 }} />
                    </Form.Item>
                    <Button
                      type='text'
                      danger
                      icon={<DeleteOutlined />}
                      disabled={fields.length <= 1}
                      onClick={() => remove(name)}
                    />
                  </Space>
                ))}
                <Button
                  type='dashed'
                  block
                  icon={<PlusOutlined />}
                  style={{ marginTop: 8 }}
                  disabled={fields.length >= MAX_DIMENSIONS}
                  onClick={() => add({ name: '', value: undefined })}
                >
                  添加维度（最多 {MAX_DIMENSIONS} 个，合计需为 100）
                </Button>
                <Form.ErrorList errors={errors} />
              </>
            )}
          </Form.List>
        </Form>
      </Modal>
    </>
  )
}
