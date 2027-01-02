import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons'
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Tag,
  Typography
} from 'antd'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../apis/client'
import type { FormatPlan, FormatPlanSchema, GradeDimension, GradeSchema, MatchEvent, PhaseType } from '../../apis/client'
import { MatchSelect } from '../../components/match-select'
import { useSelectedMatch } from '../../hooks/match-selection/match-selection'
import { usePermission } from '../../hooks/permission/use-permission'
import { errorText, gradeTypeLabel, phaseTypeLabel } from '../../utils/format'

/** 服务端 PhaseSchemaFactory 目前只实现了这四种赛制 */
const SUPPORTED_PHASE_TYPES: PhaseType[] = ['selection', 'qualification', 'roundRobin', 'knockout']

const PHASE_TYPE_OPTIONS = SUPPORTED_PHASE_TYPES.map((value) => ({ value, label: phaseTypeLabel(value) }))

const MAX_DIMENSIONS = 5
const MAX_KNOCKOUT_STEPS = 6

function emptySchema(type: PhaseType): FormatPlanSchema {
  const grade = { type: 'percentage', dimensions: [{ name: '技术', value: 100 }] }
  switch (type) {
    case 'selection':
      return { promotion: 16, onFloor: 2, grade }
    case 'qualification':
      return { promotion: 8, rounds: 1, grade }
    case 'knockout':
      return { steps: [{ rounds: 1 }, { rounds: 1 }], grade }
    default:
      return { grade }
  }
}

function cloneSchema(schema: FormatPlanSchema): FormatPlanSchema {
  return {
    promotion: schema.promotion,
    onFloor: schema.onFloor,
    rounds: schema.rounds,
    steps: schema.steps ? schema.steps.map((step) => ({ rounds: step.rounds })) : undefined,
    grade: {
      type: schema.grade?.type || 'percentage',
      dimensions: (schema.grade?.dimensions || []).map((dimension) => ({ ...dimension }))
    }
  }
}

function schemaSummary(plan: FormatPlan): string {
  const schema = plan.schema || ({} as FormatPlanSchema)
  switch (plan.type) {
    case 'selection':
      return `每组 ${schema.onFloor ?? '?'} 人上场，晋级 ${schema.promotion ?? '?'} 人`
    case 'qualification':
      return `${schema.rounds ?? '?'} 轮，晋级 ${schema.promotion ?? '?'} 人`
    case 'roundRobin':
      return '循环赛，晋级 8 人'
    case 'knockout': {
      const steps = schema.steps || []
      const participants = Math.pow(2, Math.max(steps.length - 1, 0))
      return `${steps.length} 层淘汰赛，${participants} 人参赛`
    }
    default:
      return '—'
  }
}

export const FormatsPage = () => {
  const { message } = App.useApp()
  const navigate = useNavigate()
  const [matchId, setMatchId] = useSelectedMatch()
  const [eventId, setEventId] = useState<string>()
  const [events, setEvents] = useState<MatchEvent[]>([])
  const [gradeSchemas, setGradeSchemas] = useState<GradeSchema[]>([])
  const [plans, setPlans] = useState<FormatPlan[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [draft, setDraft] = useState<FormatPlan | null>(null)

  const loadEvents = useCallback(
    async (targetMatchId: string) => {
      try {
        const res = await api.getEvents(targetMatchId)
        setEvents(res || [])
      } catch (err) {
        message.error(errorText(err, '加载赛事项目失败'))
      }
    },
    [message]
  )

  const loadFormat = useCallback(
    async (targetEventId: string) => {
      setLoading(true)
      try {
        const res = await api.getFormat(targetEventId)
        const loaded = (res?.plans || []).map((plan) => ({
          id: plan.id ?? null,
          name: plan.name,
          type: plan.type as PhaseType,
          schema: cloneSchema(plan.schema || emptySchema(plan.type as PhaseType))
        }))
        setPlans(loaded)
        setDirty(false)
      } catch (err) {
        message.error(errorText(err, '加载赛制失败'))
      } finally {
        setLoading(false)
      }
    },
    [message]
  )

  useEffect(() => {
    api
      .getGradeSchemas()
      .then((res) => setGradeSchemas(res || []))
      .catch(() => setGradeSchemas([]))
  }, [])

  useEffect(() => {
    if (matchId) loadEvents(matchId)
    else {
      setEvents([])
      setEventId(undefined)
    }
  }, [matchId, loadEvents])

  useEffect(() => {
    if (eventId) loadFormat(eventId)
    else {
      setPlans([])
      setDirty(false)
    }
  }, [eventId, loadFormat])

  const eventOptions = useMemo(
    () => events.map((event) => ({ value: event.id, label: event.name || '未命名项目' })),
    [events]
  )

  const selectedEvent = useMemo(() => events.find((event) => event.id === eventId), [events, eventId])

  /** 已生成场次的项目不能再改赛制 */
  const readOnlyByStatus = !!selectedEvent && selectedEvent.status !== 'new'
  const { can } = usePermission()
  const canWrite = can('format:write')
  const readOnly = readOnlyByStatus || !canWrite

  const openCreate = () => {
    setEditingIndex(null)
    setDraft({ id: null, name: '', type: 'selection', schema: emptySchema('selection') })
    setModalOpen(true)
  }

  const openEdit = (index: number) => {
    const plan = plans[index]
    setEditingIndex(index)
    setDraft({ id: plan.id, name: plan.name, type: plan.type, schema: cloneSchema(plan.schema) })
    setModalOpen(true)
  }

  const changeDraftType = (type: PhaseType) => {
    setDraft((prev) => (prev ? { ...prev, type, schema: emptySchema(type) } : prev))
  }

  const updateDraftSchema = (patch: Partial<FormatPlanSchema>) => {
    setDraft((prev) => (prev ? { ...prev, schema: { ...prev.schema, ...patch } } : prev))
  }

  const updateDimension = (index: number, patch: Partial<GradeDimension>) => {
    setDraft((prev) => {
      if (!prev) return prev
      const dimensions = prev.schema.grade.dimensions.map((dimension, i) =>
        i === index ? { ...dimension, ...patch } : dimension
      )
      return { ...prev, schema: { ...prev.schema, grade: { ...prev.schema.grade, dimensions } } }
    })
  }

  const applyGradeSchema = (schemaId: string) => {
    const target = gradeSchemas.find((schema) => schema.id === schemaId)
    if (!target) return
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            schema: {
              ...prev.schema,
              grade: {
                type: target.type,
                dimensions: (target.dimensions || []).map((dimension) => ({ ...dimension }))
              }
            }
          }
        : prev
    )
  }

  const validateDraft = (plan: FormatPlan): string | null => {
    if (!plan.name.trim()) return '请输入阶段名称'
    const schema = plan.schema
    if (plan.type === 'selection') {
      if (!schema.promotion || schema.promotion <= 0) return '海选晋级人数必须大于 0'
      if (!schema.onFloor || schema.onFloor < 1 || schema.onFloor > 5) return '海选每组上场人数需为 1~5'
    }
    if (plan.type === 'qualification') {
      if (!schema.promotion || schema.promotion <= 0) return '资格赛晋级人数必须大于 0'
      if (schema.promotion !== 1 && schema.promotion % 2 !== 0) return '资格赛晋级人数必须是 1 或偶数'
      if (!schema.rounds || schema.rounds < 1 || schema.rounds > 3) return '资格赛轮数只能是 1、2 或 3'
    }
    if (plan.type === 'knockout') {
      const steps = schema.steps || []
      if (steps.length < 1 || steps.length > MAX_KNOCKOUT_STEPS) return `淘汰赛层数需为 1~${MAX_KNOCKOUT_STEPS} 层`
      if (steps.some((step) => !step.rounds || step.rounds < 1)) return '淘汰赛每层的轮数必须大于 0'
    }
    const dimensions = schema.grade?.dimensions || []
    if (dimensions.length < 1 || dimensions.length > MAX_DIMENSIONS) {
      return `评分维度需为 1~${MAX_DIMENSIONS} 个`
    }
    if (dimensions.some((dimension) => !dimension.name?.trim())) return '评分维度名称不能为空'
    const total = dimensions.reduce((sum, dimension) => sum + Number(dimension.value || 0), 0)
    if (total !== 100) return `评分维度分值之和必须等于 100，当前为 ${total}`
    return null
  }

  const onModalOk = () => {
    if (!draft) return
    const error = validateDraft(draft)
    if (error) {
      message.error(error)
      return
    }
    const normalized: FormatPlan = {
      id: draft.id,
      name: draft.name.trim(),
      type: draft.type,
      schema: cloneSchema(draft.schema)
    }
    setPlans((prev) => {
      if (editingIndex === null) return [...prev, normalized]
      return prev.map((plan, index) => (index === editingIndex ? normalized : plan))
    })
    setDirty(true)
    setModalOpen(false)
    setDraft(null)
  }

  const move = (index: number, delta: number) => {
    setPlans((prev) => {
      const target = index + delta
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })
    setDirty(true)
  }

  const remove = (index: number) => {
    setPlans((prev) => prev.filter((_, i) => i !== index))
    setDirty(true)
  }

  const onSave = async () => {
    if (!eventId) return
    if (plans.length === 0) {
      message.error('请至少添加一个阶段')
      return
    }
    setSaving(true)
    try {
      await api.saveFormat(eventId, plans)
      message.success('赛制已保存')
      loadFormat(eventId)
    } catch (err) {
      message.error(errorText(err, '保存赛制失败'))
    } finally {
      setSaving(false)
    }
  }

  const draftDimensions = draft?.schema.grade.dimensions || []
  const draftTotal = draftDimensions.reduce((sum, dimension) => sum + Number(dimension.value || 0), 0)

  return (
    <>
      <Card
        title='赛制编排'
        extra={
          <Space>
            <MatchSelect value={matchId} onChange={(next) => setMatchId(next)} placeholder='选择赛事' />
            <Select
              style={{ width: 240 }}
              placeholder='选择赛事项目'
              value={eventId}
              disabled={!matchId}
              options={eventOptions}
              onChange={(next) => setEventId(next)}
              notFoundContent={matchId ? '该赛事还没有项目' : '请先选择赛事'}
            />
            <Button
              icon={<ReloadOutlined />}
              onClick={() => eventId && loadFormat(eventId)}
              loading={loading}
              disabled={!eventId}
            >
              刷新
            </Button>
            <Button type='primary' icon={<PlusOutlined />} onClick={openCreate} disabled={!eventId || readOnly}>
              添加阶段
            </Button>
            <Button
              type='primary'
              icon={<SaveOutlined />}
              onClick={onSave}
              loading={saving}
              disabled={!eventId || readOnly || !dirty}
            >
              保存赛制
            </Button>
          </Space>
        }
      >
        {!eventId ? (
          <Alert type='info' showIcon message='请先选择赛事与赛事项目，再编排它的赛制阶段' />
        ) : (
          <>
            <Alert
              type='info'
              showIcon
              style={{ marginBottom: 16 }}
              message='阶段顺序与晋级人数需满足衔接规则：海选/资格赛之后可接任意阶段；循环赛、淘汰赛之后只能接淘汰赛；资格赛需逐轮减半，循环赛需 16 进 8，淘汰赛参赛人数需为 2 的幂'
            />
            {readOnlyByStatus ? (
              <Alert
                type='warning'
                showIcon
                style={{ marginBottom: 16 }}
                message='该项目已开始或已结束，不能再修改赛制'
              />
            ) : null}
            {!canWrite ? (
              <Alert
                type='warning'
                showIcon
                style={{ marginBottom: 16 }}
                message='当前账号没有赛制编排权限，仅可查看'
              />
            ) : null}
            {gradeSchemas.length === 0 ? (
              <Alert
                type='warning'
                showIcon
                style={{ marginBottom: 16 }}
                message={
                  <Space>
                    <span>还没有任何评分标准，阶段里的评分维度需要手动填写；建议先创建评分标准</span>
                    <Button type='link' size='small' onClick={() => navigate('/grade-schemas')}>
                      去创建
                    </Button>
                  </Space>
                }
              />
            ) : null}
            {plans.length === 0 ? (
              <Empty description='还没有阶段，点击右上角「添加阶段」开始编排' />
            ) : (
              <Space direction='vertical' style={{ width: '100%' }} size={12}>
                {plans.map((plan, index) => (
                  <Card key={`${plan.id || 'new'}-${index}`} size='small'>
                    <Space style={{ width: '100%', justifyContent: 'space-between' }} align='start'>
                      <Space direction='vertical' size={4}>
                        <Space>
                          <Tag color='blue'>第 {index + 1} 阶段</Tag>
                          <Typography.Text strong>{plan.name || '未命名阶段'}</Typography.Text>
                          <Tag>{phaseTypeLabel(plan.type)}</Tag>
                          {plan.id ? null : <Tag color='green'>新增</Tag>}
                        </Space>
                        <Typography.Text type='secondary'>{schemaSummary(plan)}</Typography.Text>
                        <Space wrap size={4}>
                          <Typography.Text type='secondary'>评分：</Typography.Text>
                          <Tag color='purple'>{gradeTypeLabel(plan.schema?.grade?.type)}</Tag>
                          {(plan.schema?.grade?.dimensions || []).map((dimension, dimensionIndex) => (
                            <Tag key={`${dimension.name}-${dimensionIndex}`}>
                              {dimension.name}：{dimension.value}
                            </Tag>
                          ))}
                        </Space>
                      </Space>
                      <Space>
                        <Button
                          icon={<ArrowUpOutlined />}
                          size='small'
                          disabled={readOnly || index === 0}
                          onClick={() => move(index, -1)}
                        />
                        <Button
                          icon={<ArrowDownOutlined />}
                          size='small'
                          disabled={readOnly || index === plans.length - 1}
                          onClick={() => move(index, 1)}
                        />
                        <Button
                          icon={<EditOutlined />}
                          size='small'
                          disabled={readOnly}
                          onClick={() => openEdit(index)}
                        >
                          编辑
                        </Button>
                        <Popconfirm
                          title='删除该阶段'
                          description='删除后保存赛制时该阶段及其场次配置会被移除，确定继续？'
                          okText='删除'
                          okButtonProps={{ danger: true }}
                          cancelText='取消'
                          onConfirm={() => remove(index)}
                        >
                          <Button icon={<DeleteOutlined />} size='small' danger disabled={readOnly} />
                        </Popconfirm>
                      </Space>
                    </Space>
                  </Card>
                ))}
              </Space>
            )}
          </>
        )}
      </Card>

      <Modal
        title={editingIndex === null ? '添加阶段' : '编辑阶段'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={onModalOk}
        okText={editingIndex === null ? '添加' : '确定'}
        cancelText='取消'
        destroyOnClose
        width={720}
      >
        {draft ? (
          <Space direction='vertical' style={{ width: '100%' }} size={12}>
            <div>
              <Typography.Text strong>阶段名称</Typography.Text>
              <Input
                style={{ marginTop: 4 }}
                placeholder='如 海选、32 强淘汰赛'
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              />
            </div>
            <div>
              <Typography.Text strong>赛制类型</Typography.Text>
              <Select
                style={{ marginTop: 4, width: 240 }}
                value={draft.type}
                options={PHASE_TYPE_OPTIONS}
                disabled={!!draft.id}
                onChange={(next) => changeDraftType(next as PhaseType)}
              />
              {draft.id ? (
                <Typography.Text type='secondary' style={{ marginLeft: 12 }}>
                  已保存的阶段不能改类型，如需更换请删除后重新添加
                </Typography.Text>
              ) : null}
            </div>

            {draft.type === 'selection' ? (
              <Space size={24}>
                <div>
                  <Typography.Text strong>晋级人数</Typography.Text>
                  <InputNumber
                    style={{ marginTop: 4, width: 160 }}
                    min={1}
                    precision={0}
                    value={draft.schema.promotion}
                    onChange={(value) => updateDraftSchema({ promotion: Number(value) })}
                  />
                </div>
                <div>
                  <Typography.Text strong>每组上场人数（1~5）</Typography.Text>
                  <InputNumber
                    style={{ marginTop: 4, width: 160 }}
                    min={1}
                    max={5}
                    precision={0}
                    value={draft.schema.onFloor}
                    onChange={(value) => updateDraftSchema({ onFloor: Number(value) })}
                  />
                </div>
              </Space>
            ) : null}

            {draft.type === 'qualification' ? (
              <Space size={24}>
                <div>
                  <Typography.Text strong>晋级人数（1 或偶数）</Typography.Text>
                  <InputNumber
                    style={{ marginTop: 4, width: 180 }}
                    min={1}
                    precision={0}
                    value={draft.schema.promotion}
                    onChange={(value) => updateDraftSchema({ promotion: Number(value) })}
                  />
                </div>
                <div>
                  <Typography.Text strong>轮数（1~3）</Typography.Text>
                  <InputNumber
                    style={{ marginTop: 4, width: 160 }}
                    min={1}
                    max={3}
                    precision={0}
                    value={draft.schema.rounds}
                    onChange={(value) => updateDraftSchema({ rounds: Number(value) })}
                  />
                </div>
              </Space>
            ) : null}

            {draft.type === 'knockout' ? (
              <div>
                <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                  <Typography.Text strong>
                    淘汰赛层数：{(draft.schema.steps || []).length} 层，参赛{' '}
                    {Math.pow(2, Math.max((draft.schema.steps || []).length - 1, 0))} 人
                  </Typography.Text>
                  <Button
                    size='small'
                    icon={<PlusOutlined />}
                    disabled={(draft.schema.steps || []).length >= MAX_KNOCKOUT_STEPS}
                    onClick={() =>
                      updateDraftSchema({ steps: [...(draft.schema.steps || []), { rounds: 1 }] })
                    }
                  >
                    加一层
                  </Button>
                </Space>
                <Space wrap style={{ marginTop: 8 }}>
                  {(draft.schema.steps || []).map((step, index) => (
                    <Space key={`step-${index}`}>
                      <Typography.Text type='secondary'>第 {index + 1} 层轮数</Typography.Text>
                      <InputNumber
                        min={1}
                        precision={0}
                        style={{ width: 100 }}
                        value={step.rounds}
                        onChange={(value) => {
                          const steps = (draft.schema.steps || []).map((item, i) =>
                            i === index ? { rounds: Number(value) } : item
                          )
                          updateDraftSchema({ steps })
                        }}
                      />
                      <Button
                        type='text'
                        danger
                        size='small'
                        icon={<DeleteOutlined />}
                        disabled={(draft.schema.steps || []).length <= 1}
                        onClick={() =>
                          updateDraftSchema({
                            steps: (draft.schema.steps || []).filter((_, i) => i !== index)
                          })
                        }
                      />
                    </Space>
                  ))}
                </Space>
              </div>
            ) : null}

            <div>
              <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                <Typography.Text strong>评分维度（合计需为 100）</Typography.Text>
                <Select
                  size='small'
                  style={{ width: 220 }}
                  placeholder='从评分标准填充'
                  options={gradeSchemas.map((schema) => ({ value: schema.id, label: schema.name }))}
                  onChange={(value) => {
                    if (value) applyGradeSchema(value)
                  }}
                  value={undefined}
                />
              </Space>
              <Space direction='vertical' style={{ width: '100%', marginTop: 8 }} size={8}>
                {draftDimensions.map((dimension, index) => (
                  <Space key={`dimension-${index}`}>
                    <Input
                      placeholder='维度名称'
                      style={{ width: 220 }}
                      value={dimension.name}
                      onChange={(event) => updateDimension(index, { name: event.target.value })}
                    />
                    <InputNumber
                      min={1}
                      max={100}
                      precision={0}
                      style={{ width: 120 }}
                      value={dimension.value}
                      onChange={(value) => updateDimension(index, { value: Number(value) })}
                    />
                    <Button
                      type='text'
                      danger
                      icon={<DeleteOutlined />}
                      disabled={draftDimensions.length <= 1}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          schema: {
                            ...draft.schema,
                            grade: {
                              ...draft.schema.grade,
                              dimensions: draftDimensions.filter((_, i) => i !== index)
                            }
                          }
                        })
                      }
                    />
                  </Space>
                ))}
                <Space>
                  <Button
                    size='small'
                    icon={<PlusOutlined />}
                    disabled={draftDimensions.length >= MAX_DIMENSIONS}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        schema: {
                          ...draft.schema,
                          grade: {
                            ...draft.schema.grade,
                            dimensions: [...draftDimensions, { name: '', value: 0 }]
                          }
                        }
                      })
                    }
                  >
                    添加维度
                  </Button>
                  <Typography.Text type={draftTotal === 100 ? 'success' : 'danger'}>
                    当前合计：{draftTotal}
                  </Typography.Text>
                </Space>
              </Space>
            </div>
          </Space>
        ) : null}
      </Modal>
    </>
  )
}
