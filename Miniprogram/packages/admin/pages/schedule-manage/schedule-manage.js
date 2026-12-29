const api = require('../../../../utils/api')
const format = require('../../../../utils/format')
const ui = require('../../../../utils/ui')
const admin = require('../../common/admin')
const nav = require('../../common/nav')

function buildEventGroups(sections) {
  const map = {}
  const order = []
  ;(sections || []).forEach(function (section) {
    if (!map[section.eventId]) {
      map[section.eventId] = { eventId: section.eventId, eventName: section.eventName, sections: [] }
      order.push(section.eventId)
    }
    map[section.eventId].sections.push(section)
  })
  return order.map(function (id) {
    return map[id]
  })
}

function flattenOfficials(raw) {
  const list = []
  admin.groupOfficials(raw).forEach(function (group) {
    group.items.forEach(function (item) {
      list.push({ id: item.id, name: item.name || '未命名', typeLabel: group.label })
    })
  })
  return list
}

function decorateUnits(units, officials) {
  return (units || []).map(function (unit) {
    const next = Object.assign({}, unit)
    next.sections = (unit.sections || []).map(function (section) {
      return Object.assign({}, section, {
        key: section.phaseId + ':' + (section.alias || ''),
        aliasLabel: admin.aliasLabel(section.alias)
      })
    })
    next.totalCypher = admin.unitTotalCypher(next)
    next.refereeViews = (next.referees || []).map(function (row) {
      return {
        officials: (officials || []).map(function (official) {
          return {
            id: official.id,
            name: official.name,
            typeLabel: official.typeLabel,
            selected: (row || []).indexOf(official.id) >= 0
          }
        })
      }
    })
    return next
  })
}

Page({
  data: {
    loading: true,
    forbidden: false,
    errorText: '',
    saving: false,
    generatingId: '',
    resultText: '',
    locked: false,
    matchId: '',
    matchLabel: '',
    matches: [],
    matchNames: [],
    matchPickerIndex: 0,
    sections: [],
    units: [],
    eventNames: [],
    eventIndex: 0,
    sectionNames: [],
    sectionIndex: 0,
    addCypher: '1'
  },

  onLoad(options) {
    this.sections = []
    this.sectionsIndex = {}
    this.eventGroups = []
    this.officials = []
    this.phaseOrder = {}
    if (!nav.guardTenantAdmin(this)) return
    this.matchId = (options && options.matchId) || ''
    if (this.matchId) {
      this.loadMatches()
      this.load()
      return
    }
    this.loadMatches(true)
  },

  loadMatches(pickFirst) {
    api
      .getMatches({ perPage: 50, currentPage: 1 })
      .then((res) => {
        const list = (res && res.data) || []
        const names = list.map(function (match) {
          return match.name || '未命名赛事'
        })
        let index = 0
        if (this.matchId) {
          const found = list.findIndex(function (match) {
            return match.id === this.matchId
          }, this)
          if (found >= 0) index = found
        }
        this.setData({
          matches: list,
          matchNames: names,
          matchPickerIndex: index,
          matchLabel: names[index] || ''
        })
        if (pickFirst && list.length && !this.matchId) {
          this.matchId = list[0].id
          this.load()
        } else if (!list.length) {
          this.setData({ loading: false, errorText: '暂无可管理的赛事，请先创建赛事' })
        }
      })
      .catch((err) => {
        this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
      })
  },

  async loadPhaseOrder() {
    const order = {}
    await Promise.all(
      this.eventGroups.map(async function (group) {
        try {
          const fmt = await api.getEventFormat(group.eventId)
          order[group.eventId] = ((fmt && fmt.plans) || []).map(function (plan) {
            return plan.id
          })
        } catch (e) {
          order[group.eventId] = []
        }
      })
    )
    return order
  },

  async load() {
    this.setData({ loading: true, errorText: '' })
    try {
      const results = await Promise.all([
        api.getAvailableSections(this.matchId),
        api.getMatchSchedule(this.matchId),
        api.getMatchOfficials(this.matchId).catch(function () {
          return {}
        })
      ])
      const sections = admin.flattenSections(results[0])
      this.sections = sections
      this.sectionsIndex = admin.indexSections(sections)
      this.eventGroups = buildEventGroups(sections)
      this.officials = flattenOfficials(results[2])
      const units = admin.unitsFromServer(results[1], this.sectionsIndex).map(function (unit) {
        unit.showAdd = false
        return admin.syncRefereeRows(unit)
      })
      this.phaseOrder = await this.loadPhaseOrder()
      this.setData({
        loading: false,
        sections: sections,
        units: decorateUnits(units, this.officials),
        locked: units.some(function (unit) {
          return unit.status && unit.status !== 'new'
        })
      })
      this.updatePalette(0)
    } catch (err) {
      this.setData({ loading: false, errorText: format.mapServerMessage(err.message) })
    }
  },

  updatePalette(eventIndex) {
    const group = this.eventGroups[eventIndex]
    this.setData({
      eventIndex: eventIndex,
      eventNames: this.eventGroups.map(function (item) {
        return item.eventName || '未命名赛项'
      }),
      sectionNames: group
        ? group.sections.map(function (section) {
            return (
              (section.phaseName || '未命名阶段') +
              (section.alias ? '（' + admin.aliasLabel(section.alias) + '）' : '')
            )
          })
        : [],
      sectionIndex: 0
    })
  },

  onRetry() {
    if (this.matchId) this.load()
    else this.loadMatches(true)
  },

  onMatchChange(event) {
    const index = Number(event.detail.value) || 0
    const match = this.data.matches[index]
    if (!match) return
    this.matchId = match.id
    this.setData({ matchPickerIndex: index, matchLabel: this.data.matchNames[index] || '', resultText: '' })
    this.load()
  },

  mutateUnits(mutator) {
    if (this.data.locked) return
    const units = JSON.parse(JSON.stringify(this.data.units))
    mutator(units)
    units.forEach(admin.syncRefereeRows)
    this.setData({ units: decorateUnits(units, this.officials) })
  },

  onUnitDateChange(event) {
    const index = Number(event.currentTarget.dataset.index)
    const field = event.currentTarget.dataset.field
    const value = event.detail.value
    this.mutateUnits(function (units) {
      if (units[index]) units[index][field] = value
    })
  },

  onUnitTimeChange(event) {
    const index = Number(event.currentTarget.dataset.index)
    const field = event.currentTarget.dataset.field
    const value = event.detail.value
    this.mutateUnits(function (units) {
      if (units[index]) units[index][field] = value
    })
  },

  onArenaNameInput(event) {
    const index = Number(event.currentTarget.dataset.index)
    const value = event.detail.value
    this.mutateUnits(function (units) {
      if (units[index]) units[index].arenaName = value
    })
  },

  onToggleAddPanel(event) {
    const index = Number(event.currentTarget.dataset.index)
    this.mutateUnits(function (units) {
      if (!units[index]) return
      units.forEach(function (unit, unitIndex) {
        unit.showAdd = unitIndex === index ? !unit.showAdd : false
      })
    })
    this.setData({ addCypher: '1' })
  },

  onAddEventChange(event) {
    this.updatePalette(Number(event.detail.value) || 0)
  },

  onAddSectionChange(event) {
    this.setData({ sectionIndex: Number(event.detail.value) || 0 })
  },

  onAddCypherInput(event) {
    this.setData({ addCypher: event.detail.value })
  },

  onConfirmAddSection(event) {
    const index = Number(event.currentTarget.dataset.index)
    const group = this.eventGroups[this.data.eventIndex]
    const section = group && group.sections[this.data.sectionIndex]
    if (!section) {
      ui.toast('请选择阶段分片')
      return
    }
    const cypher = admin.toInt(this.data.addCypher)
    if (isNaN(cypher) || cypher < 1) {
      ui.toast('圈数必须是正整数')
      return
    }
    let error = ''
    this.mutateUnits(function (units) {
      const unit = units[index]
      if (!unit) return
      error = admin.canAddSection(unit, section)
      if (error) return
      unit.sections.push({
        key: section.key,
        phaseId: section.phaseId,
        alias: section.alias,
        cypher: cypher,
        eventId: section.eventId,
        eventName: section.eventName,
        phaseName: section.phaseName,
        phaseType: section.phaseType
      })
      unit.showAdd = false
    })
    if (error) ui.toast(error)
  },

  onCypherStep(event) {
    const index = Number(event.currentTarget.dataset.index)
    const sectionIndex = Number(event.currentTarget.dataset.section)
    const delta = Number(event.currentTarget.dataset.delta) || 0
    this.mutateUnits(function (units) {
      const unit = units[index]
      const section = unit && unit.sections[sectionIndex]
      if (!section) return
      const next = admin.toInt(section.cypher) + delta
      if (isNaN(next) || next < 1) return
      section.cypher = next
    })
  },

  onRemoveSection(event) {
    const index = Number(event.currentTarget.dataset.index)
    const sectionIndex = Number(event.currentTarget.dataset.section)
    this.mutateUnits(function (units) {
      const unit = units[index]
      if (!unit) return
      unit.sections.splice(sectionIndex, 1)
    })
  },

  onToggleReferee(event) {
    const index = Number(event.currentTarget.dataset.index)
    const rowIndex = Number(event.currentTarget.dataset.row)
    const officialId = event.currentTarget.dataset.official
    this.mutateUnits(function (units) {
      const unit = units[index]
      if (!unit || !unit.referees[rowIndex]) return
      const row = unit.referees[rowIndex]
      const position = row.indexOf(officialId)
      if (position >= 0) row.splice(position, 1)
      else row.push(officialId)
    })
  },

  onAddUnit() {
    this.mutateUnits(function (units) {
      const unit = admin.emptyUnit(units.length)
      unit.showAdd = false
      units.push(unit)
    })
  },

  onRemoveUnit(event) {
    const index = Number(event.currentTarget.dataset.index)
    this.mutateUnits(function (units) {
      units.splice(index, 1)
    })
  },

  onMoveUnitUp(event) {
    const index = Number(event.currentTarget.dataset.index)
    if (index <= 0) return
    this.mutateUnits(function (units) {
      const temp = units[index - 1]
      units[index - 1] = units[index]
      units[index] = temp
    })
  },

  onMoveUnitDown(event) {
    const index = Number(event.currentTarget.dataset.index)
    if (index >= this.data.units.length - 1) return
    this.mutateUnits(function (units) {
      const temp = units[index + 1]
      units[index + 1] = units[index]
      units[index] = temp
    })
  },

  async onSave() {
    if (this.data.saving || this.data.locked) return
    const error = admin.validateUnits(this.data.units, this.phaseOrder)
    if (error) {
      ui.toast(error)
      return
    }
    const confirmed = await ui.confirm('保存会按当前列表重建全部单元，确定继续？', '保存赛程')
    if (!confirmed) return
    this.setData({ saving: true })
    try {
      await api.saveMatchSchedule(this.matchId, admin.buildSchedulePlans(this.data.units))
      ui.toast('赛程已保存', 'success')
      await this.load()
    } catch (err) {
      ui.showError(err)
    }
    this.setData({ saving: false })
  },

  async onGenerate(event) {
    const index = Number(event.currentTarget.dataset.index)
    const unit = this.data.units[index]
    if (!unit || !unit.id) {
      ui.toast('请先保存赛程')
      return
    }
    const confirmed = await ui.confirm('生成场次后该单元不可再修改，确定生成？', '生成场次')
    if (!confirmed) return
    this.setData({ generatingId: unit.id })
    try {
      const result = await api.generateUnitBattles(this.matchId, unit.id)
      const summary = admin.summarizeGenerate(result)
      this.setData({ resultText: '已生成场次：' + (summary.text || '0 场') })
      ui.toast('场次已生成', 'success')
      await this.load()
    } catch (err) {
      ui.showError(err)
    }
    this.setData({ generatingId: '' })
  },

  onOpenPublish() {
    let url = '/packages/judge/pages/admin-publish/admin-publish?matchId=' + encodeURIComponent(this.matchId || '')
    const unit = this.data.units[0]
    const section = unit && unit.sections && unit.sections[0]
    if (section && section.eventId) {
      url += '&eventId=' + encodeURIComponent(section.eventId) + '&phaseId=' + encodeURIComponent(section.phaseId)
    }
    wx.navigateTo({ url: url })
  }
})
