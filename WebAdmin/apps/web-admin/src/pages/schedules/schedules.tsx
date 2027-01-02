import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteOutlined,
  PlusOutlined,
  ReloadOutlined,
  SaveOutlined,
  ThunderboltOutlined
} from '@ant-design/icons'
import {
  Alert,
  App,
  Button,
  Card,
  DatePicker,
  Empty,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Tag,
  Typography
} from 'antd'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../apis/client'
import type { ArenaSchemaItem, AvailableSectionsOfEvent, SaveSchedulePlan } from '../../apis/client'
import { MatchSelect } from '../../components/match-select'
import { useSelectedMatch } from '../../hooks/match-selection/match-selection'
import { PermissionGate } from '../../hooks/permission/permission'
import { usePermission } from '../../hooks/permission/use-permission'
import { errorText, phaseAliasLabel, phaseTypeLabel, runningStatusLabel } from '../../utils/format'

const ISO_FORMAT = 'YYYY-MM-DDTHH:mm:ss'

type SectionOption = {
  key: string
  eventId: string
  eventName: string
  phaseId: string
  phaseName: string
  phaseType: string
  alias: string
}

type UnitSection = {
  id: string | null
  phaseId: string
  alias: string
  cypher: number
}

type UnitDraft = {
  id: string | null
  status: string
  start: Dayjs | null
  end: Dayjs | null
  sections: UnitSection[]
  arenaSchemaName: string | null
  arenaSchemaReferees: string[][]
}

function flattenSections(list: AvailableSectionsOfEvent[] | null | undefined): SectionOption[] {
  if (!list) return []
  return list.flatMap((event) =>
    (event.sections || []).flatMap((phaseSections) =>
      (phaseSections || []).map((section) => ({
        key: `${section.phaseId}:${section.alias}`,
        eventId: event.eventId,
        eventName: event.eventName,
        phaseId: section.phaseId,
        phaseName: section.phaseName,
        phaseType: section.PhaseType,
        alias: section.alias
      }))
    )
  )
}

export const SchedulesPage = () => {
  const { message } = App.useApp()
  const [matchId, setMatchId] = useSelectedMatch()
  const [units, setUnits] = useState<UnitDraft[]>([])
  const [sectionOptions, setSectionOptions] = useState<SectionOption[]>([])
  const [arenaSchemas, setArenaSchemas] = useState<ArenaSchemaItem[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [generatingId, setGeneratingId] = useState<string>()
  const [sectionModalUnit, setSectionModalUnit] = useState<number | null>(null)
  const [sectionKey, setSectionKey] = useState<string>()
  const [sectionCypher, setSectionCypher] = useState<number>(1)

  const load = useCallback(
    async (targetMatchId: string) => {
      setLoading(true)
      try {
        const [available, schedule, schemas] = await Promise.all([
          api.getAvailableSections(targetMatchId).catch(() => [] as AvailableSectionsOfEvent[]),
          api.getSchedule(targetMatchId),
          api.getArenaSchemas(targetMatchId).catch(() => [] as ArenaSchemaItem[])
        ])
        setSectionOptions(flattenSections(available))
        setArenaSchemas(schemas || [])
        setUnits(
          (schedule || []).map((unit) => ({
            id: unit.id,
            status: unit.status,
            start: unit.expectedStartFrom ? dayjs(unit.expectedStartFrom) : null,
            end: unit.expectedEndAt ? dayjs(unit.expectedEndAt) : null,
            sections: (unit.sections || []).map((section) => ({
              id: section.id,
              phaseId: section.phaseId,
              alias: section.alias,
              cypher: section.cypher
            })),
            arenaSchemaName: unit.arenaSchema?.name || null,
            arenaSchemaReferees: unit.arenaSchema?.referees || []
          }))
        )
        setDirty(false)
      } catch (err) {
        message.error(errorText(err, '加载赛程失败'))
      } finally {
        setLoading(false)
      }
    },
    [message]
  )

  useEffect(() => {
    if (matchId) load(matchId)
    else {
      setUnits([])
      setSectionOptions([])
      setArenaSchemas([])
      setDirty(false)
    }
  }, [matchId, load])

  const optionByKey = useMemo(() => {
    const map = new Map<string, SectionOption>()
    sectionOptions.forEach((option) => map.set(option.key, option))
    return map
  }, [sectionOptions])

  const optionByPhaseAndAlias = useMemo(() => {
    const map = new Map<string, SectionOption>()
    sectionOptions.forEach((option) => map.set(`${option.phaseId}:${option.alias}`, option))
    return map
  }, [sectionOptions])

  const arenaSchemaOptions = useMemo(
    () =>
      arenaSchemas.map((schema) => ({
        value: schema.name,
        label: `${schema.name}（${(schema.referees || []).length} 组裁判）`
      })),
    [arenaSchemas]
  )

  /** 只要有单元已生成场次，服务端就拒绝整份赛程修改 */
  const readOnlyByStatus = units.some((unit) => unit.status !== 'new')
  const { can } = usePermission()
  const canWrite = can('schedule:write')
  const readOnly = readOnlyByStatus || !canWrite

  /** 已经被占用的阶段不允许重复编排 */
  const usedKeys = useMemo(() => {
    const set = new Set<string>()
    units.forEach((unit) => unit.sections.forEach((section) => set.add(`${section.phaseId}:${section.alias}`)))
    return set
  }, [units])

  const updateUnit = (index: number, patch: Partial<UnitDraft>) => {
    setUnits((prev) => prev.map((unit, i) => (i === index ? { ...unit, ...patch } : unit)))
    setDirty(true)
  }

  const addUnit = () => {
    setUnits((prev) => [
      ...prev,
      { id: null, status: 'new', start: null, end: null, sections: [], arenaSchemaName: null, arenaSchemaReferees: [] }
    ])
    setDirty(true)
  }

  const moveUnit = (index: number, delta: number) => {
    setUnits((prev) => {
      const target = index + delta
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })
    setDirty(true)
  }

  const removeUnit = (index: number) => {
    setUnits((prev) => prev.filter((_, i) => i !== index))
    setDirty(true)
  }

  const openSectionModal = (unitIndex: number) => {
    setSectionModalUnit(unitIndex)
    setSectionKey(undefined)
    setSectionCypher(1)
  }

  const onAddSection = () => {
    if (sectionModalUnit === null) return
    const option = sectionKey ? optionByKey.get(sectionKey) : undefined
    if (!option) {
      message.error('请选择要编排的阶段')
      return
    }
    const unit = units[sectionModalUnit]
    const existing = unit.sections.map((section) => optionByPhaseAndAlias.get(`${section.phaseId}:${section.alias}`))
    if (existing.some((item) => item && item.eventId === option.eventId)) {
      message.error('同一单元内不能编排来自同一赛事项目的两个阶段')
      return
    }
    if (existing.some((item) => item && item.phaseType !== option.phaseType)) {
      message.error('同一单元内的阶段必须是同一种赛制类型')
      return
    }
    const totalCypher = unit.sections.reduce((sum, section) => sum + section.cypher, 0) + Number(sectionCypher || 0)
    const limit = option.phaseType === 'selection' ? 4 : 2
    if (totalCypher > limit) {
      message.error(`${option.phaseType === 'selection' ? '海选' : '非海选'}单元的 cypher 总数不能超过 ${limit}`)
      return
    }
    updateUnit(sectionModalUnit, {
      sections: [...unit.sections, { id: null, phaseId: option.phaseId, alias: option.alias, cypher: Number(sectionCypher || 1) }]
    })
    setSectionModalUnit(null)
  }

  const onSave = async () => {
    if (!matchId) return
    if (units.length === 0) {
      message.error('请至少添加一个赛程单元')
      return
    }
    if (units.some((unit) => unit.sections.length === 0)) {
      message.error('每个单元至少需要编排一个阶段')
      return
    }
    const plans: SaveSchedulePlan[] = units.map((unit) => ({
      id: unit.id,
      expectedStartFrom: unit.start ? unit.start.format(ISO_FORMAT) : null,
      expectedEndAt: unit.end ? unit.end.format(ISO_FORMAT) : null,
      sections: unit.sections.map((section) => ({
        id: section.id,
        phaseId: section.phaseId,
        alias: section.alias,
        cypher: Number(section.cypher)
      })),
      arenaSchema: unit.arenaSchemaName
        ? { name: unit.arenaSchemaName, referees: unit.arenaSchemaReferees }
        : null
    }))
    setSaving(true)
    try {
      await api.saveSchedule(matchId, plans)
      message.success('赛程已保存')
      load(matchId)
    } catch (err) {
      message.error(errorText(err, '保存赛程失败'))
    } finally {
      setSaving(false)
    }
  }

  const onGenerate = async (unit: UnitDraft) => {
    if (!matchId || !unit.id) return
    setGeneratingId(unit.id)
    try {
      const res = await api.generateUnitBattles(matchId, unit.id)
      const battleCount = (res?.phases || []).reduce((sum, phase) => sum + (phase.battleCount || 0), 0)
      message.success(`场次已生成，共 ${battleCount} 场对战`)
      load(matchId)
    } catch (err) {
      message.error(errorText(err, '生成场次失败'))
    } finally {
      setGeneratingId(undefined)
    }
  }

  const availableSelectOptions = useMemo(
    () =>
      sectionOptions
        .filter((option) => !usedKeys.has(option.key))
        .map((option) => ({
          value: option.key,
          label: `${option.eventName} / ${option.phaseName} / ${phaseAliasLabel(option.alias)}（${phaseTypeLabel(
            option.phaseType
          )}）`
        })),
    [sectionOptions, usedKeys]
  )

  return (
    <>
      <Card
        title='赛程编排'
        extra={
          <Space>
            <MatchSelect value={matchId} onChange={(next) => setMatchId(next)} placeholder='选择赛事' />
            <Button
              icon={<ReloadOutlined />}
              onClick={() => matchId && load(matchId)}
              loading={loading}
              disabled={!matchId}
            >
              刷新
            </Button>
            <Button type='primary' icon={<PlusOutlined />} onClick={addUnit} disabled={!matchId || readOnly}>
              添加单元
            </Button>
            <Button
              type='primary'
              icon={<SaveOutlined />}
              onClick={onSave}
              loading={saving}
              disabled={!matchId || readOnly || !dirty}
            >
              保存赛程
            </Button>
          </Space>
        }
      >
        {!matchId ? (
          <Alert type='info' showIcon message='请先在右上角选择一场赛事，再编排它的赛程单元' />
        ) : (
          <>
            <Alert
              type='info'
              showIcon
              style={{ marginBottom: 16 }}
              message='可编排的阶段来自各项目的赛制；同一单元内的阶段必须是同一赛制类型且来自不同项目，海选单元 cypher 合计不超过 4、其它不超过 2，单元 cypher 合计不能超过所选舞台方案的裁判组数'
            />
            {readOnlyByStatus ? (
              <Alert
                type='warning'
                showIcon
                style={{ marginBottom: 16 }}
                message='已有单元生成场次，服务端不允许再修改赛程；如需调整请先在执裁端或数据库中回退该单元'
              />
            ) : null}
            {!canWrite ? (
              <Alert
                type='warning'
                showIcon
                style={{ marginBottom: 16 }}
                message='当前账号没有赛程编排权限，仅可查看'
              />
            ) : null}
            {sectionOptions.length === 0 ? (
              <Alert
                type='warning'
                showIcon
                style={{ marginBottom: 16 }}
                message='该赛事下还没有任何已配置赛制的项目，请先到「赛制编排」为项目配置阶段'
              />
            ) : null}
            {units.length === 0 ? (
              <Empty description='还没有赛程单元，点击右上角「添加单元」开始编排' />
            ) : (
              <Space direction='vertical' style={{ width: '100%' }} size={12}>
                {units.map((unit, index) => (
                  <Card
                    key={`${unit.id || 'new'}-${index}`}
                    size='small'
                    title={
                      <Space>
                        <Tag color='blue'>第 {index + 1} 单元</Tag>
                        <Tag color={unit.status === 'new' ? 'default' : 'processing'}>
                          {runningStatusLabel(unit.status)}
                        </Tag>
                        {unit.id ? null : <Tag color='green'>未保存</Tag>}
                      </Space>
                    }
                    extra={
                      <Space>
                        <Button
                          icon={<ArrowUpOutlined />}
                          size='small'
                          disabled={readOnly || index === 0}
                          onClick={() => moveUnit(index, -1)}
                        />
                        <Button
                          icon={<ArrowDownOutlined />}
                          size='small'
                          disabled={readOnly || index === units.length - 1}
                          onClick={() => moveUnit(index, 1)}
                        />
                        <Button
                          icon={<PlusOutlined />}
                          size='small'
                          disabled={readOnly || availableSelectOptions.length === 0}
                          onClick={() => openSectionModal(index)}
                        >
                          编排阶段
                        </Button>
                        <Popconfirm
                          title='删除该单元'
                          description='删除后保存赛程时该单元会被移除，确定继续？'
                          okText='删除'
                          okButtonProps={{ danger: true }}
                          cancelText='取消'
                          onConfirm={() => removeUnit(index)}
                        >
                          <Button icon={<DeleteOutlined />} size='small' danger disabled={readOnly} />
                        </Popconfirm>
                      </Space>
                    }
                  >
                    <Space direction='vertical' style={{ width: '100%' }} size={12}>
                      <Space wrap>
                        <Typography.Text strong>预计时间</Typography.Text>
                        <DatePicker.RangePicker
                          showTime={{ format: 'HH:mm' }}
                          format='YYYY-MM-DD HH:mm'
                          value={[unit.start, unit.end]}
                          disabled={readOnly}
                          onChange={(range) =>
                            updateUnit(index, { start: range?.[0] || null, end: range?.[1] || null })
                          }
                        />
                        <Typography.Text type='secondary'>选填，用于现场大屏与选手端展示</Typography.Text>
                      </Space>
                      <Space wrap>
                        <Typography.Text strong>舞台方案</Typography.Text>
                        <Select
                          style={{ width: 280 }}
                          placeholder='选择舞台方案'
                          value={unit.arenaSchemaName || undefined}
                          disabled={readOnly}
                          options={arenaSchemaOptions}
                          onChange={(value) => {
                            const schema = arenaSchemas.find((item) => item.name === value)
                            updateUnit(index, {
                              arenaSchemaName: value,
                              arenaSchemaReferees: schema?.referees || []
                            })
                          }}
                          notFoundContent='请先到「舞台方案」创建方案'
                        />
                        {unit.arenaSchemaName &&
                        !arenaSchemas.some((schema) => schema.name === unit.arenaSchemaName) ? (
                          <Typography.Text type='warning'>
                            当前方案「{unit.arenaSchemaName}」已不在方案列表中，保存后会沿用原有裁判组
                          </Typography.Text>
                        ) : null}
                      </Space>
                      {unit.sections.length === 0 ? (
                        <Typography.Text type='secondary'>还没有编排阶段</Typography.Text>
                      ) : (
                        <Space direction='vertical' style={{ width: '100%' }} size={4}>
                          {unit.sections.map((section, sectionIndex) => {
                            const option = optionByPhaseAndAlias.get(`${section.phaseId}:${section.alias}`)
                            return (
                              <Space key={`${section.phaseId}-${section.alias}-${sectionIndex}`} wrap>
                                <Tag>{option ? option.eventName : '未知项目'}</Tag>
                                <Tag color='blue'>{option ? option.phaseName : section.phaseId}</Tag>
                                <Tag color='purple'>{phaseAliasLabel(section.alias)}</Tag>
                                <Typography.Text type='secondary'>cypher</Typography.Text>
                                <InputNumber
                                  min={1}
                                  max={4}
                                  precision={0}
                                  size='small'
                                  style={{ width: 80 }}
                                  value={section.cypher}
                                  disabled={readOnly}
                                  onChange={(value) => {
                                    const sections = unit.sections.map((item, i) =>
                                      i === sectionIndex ? { ...item, cypher: Number(value || 1) } : item
                                    )
                                    updateUnit(index, { sections })
                                  }}
                                />
                                <Button
                                  type='text'
                                  danger
                                  size='small'
                                  icon={<DeleteOutlined />}
                                  disabled={readOnly}
                                  onClick={() =>
                                    updateUnit(index, {
                                      sections: unit.sections.filter((_, i) => i !== sectionIndex)
                                    })
                                  }
                                />
                              </Space>
                            )
                          })}
                          <Typography.Text type='secondary'>
                            cypher 合计：{unit.sections.reduce((sum, section) => sum + section.cypher, 0)}；舞台方案裁判组：
                            {unit.arenaSchemaReferees.length}
                          </Typography.Text>
                        </Space>
                      )}
                      {unit.id ? (
                        <Space>
                          <PermissionGate code='schedule:generate'>
                            <Popconfirm
                              title='为该单元生成场次'
                              description='生成后该单元进入进行中，整份赛程将不能再修改，确定继续？'
                              okText='生成'
                              cancelText='取消'
                              onConfirm={() => onGenerate(unit)}
                            >
                              <Button
                                icon={<ThunderboltOutlined />}
                                size='small'
                                loading={generatingId === unit.id}
                                disabled={unit.sections.length === 0 || !unit.arenaSchemaName}
                              >
                                生成场次
                              </Button>
                            </Popconfirm>
                          </PermissionGate>
                          <Typography.Text type='secondary'>
                            {unit.sections.length === 0
                              ? '请先编排阶段并保存'
                              : !unit.arenaSchemaName
                                ? '请先选择舞台方案并保存'
                                : '生成后不可撤销'}
                          </Typography.Text>
                        </Space>
                      ) : (
                        <Typography.Text type='secondary'>保存赛程后才能生成场次</Typography.Text>
                      )}
                    </Space>
                  </Card>
                ))}
              </Space>
            )}
          </>
        )}
      </Card>

      <Modal
        title='编排阶段'
        open={sectionModalUnit !== null}
        onCancel={() => setSectionModalUnit(null)}
        onOk={onAddSection}
        okText='添加'
        cancelText='取消'
        destroyOnClose
        width={640}
      >
        <Space direction='vertical' style={{ width: '100%' }} size={12}>
          <div>
            <Typography.Text strong>选择阶段</Typography.Text>
            <Select
              style={{ marginTop: 4, width: '100%' }}
              placeholder='选择项目 / 阶段 / 别名'
              value={sectionKey}
              options={availableSelectOptions}
              showSearch
              optionFilterProp='label'
              onChange={(value) => setSectionKey(value)}
              notFoundContent='没有可编排的阶段'
            />
          </div>
          <div>
            <Typography.Text strong>cypher 数量</Typography.Text>
            <InputNumber
              style={{ marginTop: 4, width: 160 }}
              min={1}
              max={4}
              precision={0}
              value={sectionCypher}
              onChange={(value) => setSectionCypher(Number(value || 1))}
            />
            <Typography.Text type='secondary' style={{ marginLeft: 12 }}>
              该阶段并行使用几组裁判
            </Typography.Text>
          </div>
        </Space>
      </Modal>
    </>
  )
}
