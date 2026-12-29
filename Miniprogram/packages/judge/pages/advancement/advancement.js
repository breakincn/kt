const api = require('../../../../utils/api')
const judgeApi = require('../../../../utils/judge-api')
const session = require('../../../../utils/session')
const ui = require('../../../../utils/ui')
const util = require('../../common/util')

Page({
  data: {
    loading: true,
    refreshing: false,
    errorText: '',
    needMatchPick: false,
    matches: [],
    matchId: '',
    matchName: '',
    sourceGroups: [],
    targetSlots: [],
    mappings: [],
    selectedSourceKey: '',
    selectedSourceGroupId: '',
    selectedSourceRank: 0,
    selectedSourceLabel: '',
    selectedSlotId: '',
    selectedSlotLabel: '',
    canSaveMapping: false,
    busy: false
  },

  onLoad(options) {
    const s = session.getSession()
    if (!s || !session.isTenantAdmin(s.role)) {
      ui.toast('仅租户管理员可维护晋级映射')
      setTimeout(function () {
        wx.reLaunch({ url: '/pages/me/me' })
      }, 600)
      return
    }
    this.matchId = (options && options.matchId) || ''
    this.setData({
      matchId: this.matchId,
      matchName: (options && options.matchName) || '',
      needMatchPick: !this.matchId,
      loading: true
    })
  },

  onShow() {
    if (this.started) return
    this.started = true
    if (this.matchId) this.loadSetup(false)
    else this.loadMatches()
  },

  async loadMatches() {
    this.setData({ loading: true, errorText: '', refreshing: false })
    try {
      const res = await api.getMatches({ perPage: 50, currentPage: 1 })
      const matches = ((res && res.data) || []).map(function (m) {
        return { id: m.id, name: m.name || '未命名赛事' }
      })
      this.setData({ matches: matches, loading: false })
    } catch (err) {
      this.setData({ loading: false, errorText: util.errorText(err) })
    }
  },

  async onSelectMatch(event) {
    const id = event.currentTarget.dataset.id
    if (!id) return
    this.matchId = id
    this.setData({
      matchId: id,
      needMatchPick: false,
      selectedSourceKey: '',
      selectedSourceGroupId: '',
      selectedSourceRank: 0,
      selectedSourceLabel: '',
      selectedSlotId: '',
      selectedSlotLabel: '',
      canSaveMapping: false
    })
    await this.loadSetup(false)
  },

  async loadSetup(silent) {
    if (!this.matchId) return
    if (!silent) this.setData({ loading: true, errorText: '' })
    try {
      const res = await judgeApi.getAdvancementSetup(this.matchId)
      const mappings = (res.mappings || []).map(function (item) {
        return {
          id: item.id,
          sourceLine:
            item.sourceGroupLabel +
            ' · 第 ' +
            item.sourceRank +
            ' 名' +
            (item.sourceRowName ? '（' + item.sourceRowName + '）' : ''),
          targetLine: item.targetBattleLabel + ' · ' + item.targetSlotLabel,
          applied: !!item.applied,
          canApply: !!item.canApply,
          canDelete: !!item.canDelete,
          blockedReason: item.blockedReason || '',
          appliedAtText: util.formatDateTime(item.appliedAt)
        }
      })
      const sourceGroups = (res.sourceGroups || []).map(function (group) {
        return Object.assign({}, group, {
          rows: (group.rows || []).map(function (row) {
            return Object.assign({}, row, { key: group.groupId + ':' + row.rank })
          })
        })
      })
      const targetSlots = res.targetSlots || []
      let selectedSourceKey = this.data.selectedSourceKey
      let selectedSourceGroupId = this.data.selectedSourceGroupId
      let selectedSourceRank = this.data.selectedSourceRank
      let selectedSourceLabel = this.data.selectedSourceLabel
      const sourceStillValid = sourceGroups.some(function (group) {
        return (
          group.groupId === selectedSourceGroupId &&
          (group.rows || []).some(function (row) {
            return Number(row.rank) === selectedSourceRank
          })
        )
      })
      if (!sourceStillValid) {
        selectedSourceKey = ''
        selectedSourceGroupId = ''
        selectedSourceRank = 0
        selectedSourceLabel = ''
      }
      let selectedSlotId = this.data.selectedSlotId
      let selectedSlotLabel = this.data.selectedSlotLabel
      const slotStillValid = targetSlots.some(function (slot) {
        return slot.breakerId === selectedSlotId && slot.canMap
      })
      if (!slotStillValid) {
        selectedSlotId = ''
        selectedSlotLabel = ''
      }
      this.setData({
        loading: false,
        refreshing: false,
        matchName: (res.match && res.match.name) || this.data.matchName,
        sourceGroups: sourceGroups,
        targetSlots: targetSlots,
        mappings: mappings,
        selectedSourceKey: selectedSourceKey,
        selectedSourceGroupId: selectedSourceGroupId,
        selectedSourceRank: selectedSourceRank,
        selectedSourceLabel: selectedSourceLabel,
        selectedSlotId: selectedSlotId,
        selectedSlotLabel: selectedSlotLabel,
        canSaveMapping: !!(selectedSourceKey && selectedSlotId && !this.data.busy)
      })
    } catch (err) {
      this.setData({
        loading: false,
        refreshing: false,
        errorText: util.errorText(err)
      })
      if (err && err.needLogin) util.showError(err)
    }
  },

  onSelectSource(event) {
    if (this.data.busy) return
    const groupId = event.currentTarget.dataset.group
    const rank = Number(event.currentTarget.dataset.rank)
    const name = event.currentTarget.dataset.name || ''
    if (!groupId || !rank) return
    const key = groupId + ':' + rank
    this.setData({
      selectedSourceKey: key,
      selectedSourceGroupId: groupId,
      selectedSourceRank: rank,
      selectedSourceLabel: '第 ' + rank + ' 名' + (name ? ' · ' + name : ''),
      canSaveMapping: !!this.data.selectedSlotId
    })
  },

  onSelectSlot(event) {
    if (this.data.busy) return
    const id = event.currentTarget.dataset.id
    if (!id) return
    const slot = (this.data.targetSlots || []).find(function (item) {
      return item.breakerId === id
    })
    if (!slot) return
    if (!slot.canMap) {
      ui.toast(slot.blockedReason || '该槽位当前不可用')
      return
    }
    if (this.data.selectedSlotId === id) {
      this.setData({
        selectedSlotId: '',
        selectedSlotLabel: '',
        canSaveMapping: false
      })
      return
    }
    this.setData({
      selectedSlotId: id,
      selectedSlotLabel: slot.battleLabel + ' · ' + slot.slotLabel,
      canSaveMapping: !!this.data.selectedSourceKey
    })
  },

  async onSaveMapping() {
    if (this.data.busy) return
    if (!this.data.selectedSourceGroupId || !this.data.selectedSourceRank || !this.data.selectedSlotId) {
      ui.toast('请先选择来源名次和目标槽位')
      return
    }
    this.setData({ busy: true, canSaveMapping: false })
    try {
      await judgeApi.saveAdvancementMapping({
        sourceGroupId: this.data.selectedSourceGroupId,
        sourceRank: this.data.selectedSourceRank,
        targetBreakerId: this.data.selectedSlotId
      })
      this.setData({
        busy: false,
        selectedSourceKey: '',
        selectedSourceGroupId: '',
        selectedSourceRank: 0,
        selectedSourceLabel: '',
        selectedSlotId: '',
        selectedSlotLabel: '',
        canSaveMapping: false
      })
      ui.toast('晋级映射已保存', 'success')
      await this.loadSetup(true)
    } catch (err) {
      util.showError(err)
      this.setData({ busy: false, canSaveMapping: !!(this.data.selectedSourceKey && this.data.selectedSlotId) })
    }
  },

  async onDeleteMapping(event) {
    if (this.data.busy) return
    const id = event.currentTarget.dataset.id
    if (!id) return
    const mapping = (this.data.mappings || []).find(function (item) {
      return item.id === id
    })
    if (!mapping || !mapping.canDelete) {
      ui.toast('该晋级映射已应用，不能删除')
      return
    }
    const ok = await ui.confirm('删除后该来源名次与目标槽位的映射将失效。确定删除吗？', '删除映射')
    if (!ok) return
    this.setData({ busy: true })
    try {
      await judgeApi.deleteAdvancementMapping(id)
      ui.toast('映射已删除', 'success')
      this.setData({ busy: false })
      await this.loadSetup(true)
    } catch (err) {
      util.showError(err)
      this.setData({ busy: false })
    }
  },

  async onApplyMapping(event) {
    if (this.data.busy) return
    const id = event.currentTarget.dataset.id
    if (!id) return
    const mapping = (this.data.mappings || []).find(function (item) {
      return item.id === id
    })
    if (!mapping) return
    if (!mapping.canApply) {
      ui.toast(mapping.blockedReason || '该晋级映射当前不能应用')
      return
    }
    const ok = await ui.confirm(
      '应用后目标槽位将确定为来源排名的选手；目标场次开始后不能修改。确定应用晋级吗？',
      '应用晋级'
    )
    if (!ok) return
    this.setData({ busy: true })
    try {
      await judgeApi.applyAdvancementMapping(id)
      ui.toast('晋级已应用', 'success')
      this.setData({ busy: false })
      await this.loadSetup(true)
    } catch (err) {
      util.showError(err)
      this.setData({ busy: false })
    }
  },

  onPullDown() {
    this.setData({ refreshing: true })
    if (this.matchId) this.loadSetup(true)
    else this.loadMatches()
  },

  onRefresh() {
    this.onPullDown()
  },

  onRetry() {
    if (this.data.needMatchPick) this.loadMatches()
    else this.loadSetup(false)
  },

  onBack() {
    util.backOr('/pages/me/me')
  }
})
