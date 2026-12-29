const api = require('../../../../utils/api')
const format = require('../../../../utils/format')
const ui = require('../../../../utils/ui')
const admin = require('../../common/admin')
const nav = require('../../common/nav')

function optionIndex(options, value) {
  const index = (options || []).findIndex(function (item) {
    return item.value === value
  })
  return index >= 0 ? index : 0
}

function decorate(plan) {
  plan.typeIndex = optionIndex(admin.PHASE_TYPE_OPTIONS, plan.type)
  plan.gradeTypeIndex = optionIndex(admin.GRADE_TYPE_OPTIONS, plan.gradeType)
  return plan
}

function clone(phases) {
  return JSON.parse(JSON.stringify(phases || []))
}

function parseDimensions(raw) {
  if (Array.isArray(raw)) return raw
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch (e) {
      return []
    }
  }
  return []
}

Page({
  data: {
    loading: true,
    forbidden: false,
    errorText: '',
    saving: false,
    eventId: '',
    eventName: '',
    matchId: '',
    eventStatus: 'new',
    eventStatusLabel: '',
    readOnly: false,
    needEventPick: false,
    eventNames: [],
    eventPickerIndex: 0,
    phases: [],
    typeOptions: admin.PHASE_TYPE_OPTIONS,
    gradeTypeOptions: admin.GRADE_TYPE_OPTIONS,
    presets: [],
    presetNames: ['选择评分标准模板']
  },

  onLoad(options) {
    if (!nav.guardTenantAdmin(this)) return
    const matchId = (options && options.matchId) || ''
    this.eventId = (options && options.eventId) || ''
    this.setData({
      eventId: this.eventId,
      eventName: (options && options.eventName) || '',
      matchId: matchId
    })
    if (!this.eventId) {
      if (!matchId) {
        this.setData({ loading: false, errorText: '请从「项目管理」进入阶段管理' })
        return
      }
      this.loadEventOptions()
      return
    }
    this.load()
  },

  loadEventOptions() {
    this.setData({ loading: true, errorText: '' })
    api
      .getEvents(this.data.matchId)
      .then((list) => {
        const events = list || []
        if (!events.length) {
          this.setData({ loading: false, errorText: '该赛事还没有项目，请先在项目管理中创建' })
          return
        }
        this.setData({
          loading: false,
          needEventPick: true,
          eventNames: events.map(function (event) {
            return event.name || '未命名项目'
          }),
          eventPickerIndex: 0
        })
        this.eventOptions = events
      })
      .catch((err) => {
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
  },

  onEventPickerChange(event) {
    this.setData({ eventPickerIndex: Number(event.detail.value) || 0 })
  },

  onPickEvent() {
    const event = (this.eventOptions || [])[this.data.eventPickerIndex]
    if (!event) return
    this.eventId = event.id
    this.setData({
      needEventPick: false,
      eventId: event.id,
      eventName: event.name || '',
      loading: true,
      errorText: ''
    })
    this.load()
  },

  load() {
    this.setData({ loading: true, errorText: '' })
    Promise.all([
      api.getEvent(this.eventId).catch(function () {
        return null
      }),
      api.getEventFormat(this.eventId),
      api.getGradeSchemas().catch(function () {
        return []
      })
    ])
      .then((results) => {
        const event = results[0] || {}
        const fmt = results[1] || {}
        const rawPresets = results[2] || []
        const status = event.status || 'new'
        const phases = ((fmt && fmt.plans) || []).map(function (plan) {
          return decorate(admin.planFromServer(plan))
        })
        const presets = rawPresets.map(function (preset) {
          return {
            id: preset.id,
            name: preset.name || '评分标准',
            type: preset.type || 'percentage',
            dimensions: parseDimensions(preset.dimensions).map(function (dimension) {
              return { name: dimension.name || '', value: dimension.value }
            })
          }
        })
        this.setData({
          loading: false,
          eventStatus: status,
          eventStatusLabel: format.matchStatusLabel(status),
          readOnly: status !== 'new',
          phases: phases,
          presets: presets,
          presetNames: ['选择评分标准模板'].concat(
            presets.map(function (preset) {
              return preset.name
            })
          )
        })
      })
      .catch((err) => {
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
  },

  onRetry() {
    if (this.eventId) this.load()
    else if (this.data.matchId) this.loadEventOptions()
    else this.setData({ loading: false, errorText: '请从「项目管理」进入阶段管理' })
  },

  mutate(mutator) {
    if (this.data.readOnly) return
    const phases = clone(this.data.phases)
    mutator(phases)
    this.setData({ phases: phases.map(decorate) })
  },

  onNameInput(event) {
    const index = Number(event.currentTarget.dataset.index)
    const value = event.detail.value
    this.mutate(function (phases) {
      if (phases[index]) phases[index].name = value
    })
  },

  onTypeChange(event) {
    const index = Number(event.currentTarget.dataset.index)
    const optionIndexValue = Number(event.detail.value) || 0
    const type = admin.PHASE_TYPE_OPTIONS[optionIndexValue].value
    const locked = this.data.phases[index] && this.data.phases[index].lockedType
    if (locked) {
      ui.toast('已保存的阶段不能更改类型')
      return
    }
    this.mutate(function (phases) {
      const plan = phases[index]
      if (!plan) return
      plan.type = type
      if (type === 'knockout' && (!plan.steps || !plan.steps.length)) {
        plan.steps = [{ rounds: 1 }, { rounds: 1 }]
      }
    })
  },

  onNumberInput(event) {
    const index = Number(event.currentTarget.dataset.index)
    const field = event.currentTarget.dataset.field
    const value = event.detail.value
    this.mutate(function (phases) {
      if (phases[index]) phases[index][field] = value
    })
  },

  onStepRoundsInput(event) {
    const index = Number(event.currentTarget.dataset.index)
    const stepIndex = Number(event.currentTarget.dataset.step)
    const value = event.detail.value
    this.mutate(function (phases) {
      const plan = phases[index]
      if (plan && plan.steps && plan.steps[stepIndex]) plan.steps[stepIndex].rounds = value
    })
  },

  onAddStep(event) {
    const index = Number(event.currentTarget.dataset.index)
    this.mutate(function (phases) {
      const plan = phases[index]
      if (!plan) return
      plan.steps = (plan.steps || []).concat([{ rounds: 1 }])
    })
  },

  onRemoveStep(event) {
    const index = Number(event.currentTarget.dataset.index)
    const stepIndex = Number(event.currentTarget.dataset.step)
    this.mutate(function (phases) {
      const plan = phases[index]
      if (!plan || !plan.steps) return
      plan.steps.splice(stepIndex, 1)
    })
  },

  onGradeTypeChange(event) {
    const index = Number(event.currentTarget.dataset.index)
    const optionIndexValue = Number(event.detail.value) || 0
    const gradeType = admin.GRADE_TYPE_OPTIONS[optionIndexValue].value
    this.mutate(function (phases) {
      if (phases[index]) phases[index].gradeType = gradeType
    })
  },

  onDimNameInput(event) {
    const index = Number(event.currentTarget.dataset.index)
    const dimIndex = Number(event.currentTarget.dataset.dim)
    const value = event.detail.value
    this.mutate(function (phases) {
      const plan = phases[index]
      if (plan && plan.dimensions[dimIndex]) plan.dimensions[dimIndex].name = value
    })
  },

  onDimValueInput(event) {
    const index = Number(event.currentTarget.dataset.index)
    const dimIndex = Number(event.currentTarget.dataset.dim)
    const value = event.detail.value
    this.mutate(function (phases) {
      const plan = phases[index]
      if (plan && plan.dimensions[dimIndex]) plan.dimensions[dimIndex].value = value
    })
  },

  onAddDim(event) {
    const index = Number(event.currentTarget.dataset.index)
    this.mutate(function (phases) {
      const plan = phases[index]
      if (!plan) return
      plan.dimensions = (plan.dimensions || []).concat([{ name: '', value: '' }])
    })
  },

  onRemoveDim(event) {
    const index = Number(event.currentTarget.dataset.index)
    const dimIndex = Number(event.currentTarget.dataset.dim)
    this.mutate(function (phases) {
      const plan = phases[index]
      if (!plan) return
      plan.dimensions.splice(dimIndex, 1)
    })
  },

  onPresetChange(event) {
    const index = Number(event.currentTarget.dataset.index)
    const presetIndex = (Number(event.detail.value) || 0) - 1
    const preset = this.data.presets[presetIndex]
    if (!preset) return
    this.mutate(function (phases) {
      const plan = phases[index]
      if (!plan) return
      plan.gradeType = preset.type
      plan.dimensions = preset.dimensions.map(function (dimension) {
        return { name: dimension.name, value: dimension.value }
      })
    })
    ui.toast('已套用「' + preset.name + '」')
  },

  onMoveUp(event) {
    const index = Number(event.currentTarget.dataset.index)
    if (index <= 0) return
    this.mutate(function (phases) {
      const temp = phases[index - 1]
      phases[index - 1] = phases[index]
      phases[index] = temp
    })
  },

  onMoveDown(event) {
    const index = Number(event.currentTarget.dataset.index)
    if (index >= this.data.phases.length - 1) return
    this.mutate(function (phases) {
      const temp = phases[index + 1]
      phases[index + 1] = phases[index]
      phases[index] = temp
    })
  },

  onRemove(event) {
    const index = Number(event.currentTarget.dataset.index)
    this.mutate(function (phases) {
      phases.splice(index, 1)
    })
  },

  onAddPhase() {
    if (this.data.readOnly) return
    const phases = clone(this.data.phases)
    phases.push(admin.defaultPlan('selection', phases.length))
    this.setData({ phases: phases.map(decorate) })
  },

  async onSave() {
    if (this.data.saving || this.data.readOnly) return
    const error = admin.validatePhases(this.data.phases)
    if (error) {
      ui.toast(error)
      return
    }
    this.setData({ saving: true })
    try {
      await api.saveEventFormat(this.eventId, admin.buildFormatPlans(this.data.phases))
      ui.toast('赛制已保存', 'success')
      this.load()
    } catch (err) {
      ui.showError(err)
    }
    this.setData({ saving: false })
  }
})
