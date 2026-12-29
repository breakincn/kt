const api = require('../../../../utils/api')
const judgeApi = require('../../../../utils/judge-api')
const session = require('../../../../utils/session')
const ui = require('../../../../utils/ui')
const util = require('../../common/util')

const BATTLE_TYPE = {
  solo: '单人海选',
  versus: '红蓝对战'
}

const PUB_STATUS = {
  draft: { label: '草稿', cls: 'j-chip-yellow' },
  published: { label: '已发布', cls: 'j-chip-green' },
  cancelled: { label: '已取消', cls: '' }
}

const FUNCTION_LABEL = {
  judge: '裁判',
  headJudge: '裁判长',
  chair: '主评审'
}

function decoratePublications(list) {
  return (list || []).map(function (item) {
    const snap = item.battleSnapshot || {}
    const breakers = (snap.breakers || [])
      .map(function (b) {
        const side = b.side === 'red' ? '红方 ' : b.side === 'blue' ? '蓝方 ' : ''
        return side + (b.name || '')
      })
      .join('  /  ')
    const meta = PUB_STATUS[item.status] || { label: item.status || '', cls: '' }
    return {
      id: item.id,
      battleId: item.battleId,
      ruleConfigId: item.ruleConfigId || '',
      judgeOfficialIds: item.judgeOfficialIds || [],
      status: item.status,
      statusLabel: meta.label,
      statusClass: meta.cls,
      title: (snap.eventName || '赛事项目') + ' · ' + (snap.phaseName || '阶段'),
      battleLabel: '第 ' + (Number(snap.battleIndex) + 1) + ' 场 · ' + (BATTLE_TYPE[snap.battleType] || '场次'),
      participantsText: breakers,
      judgeCount: item.judgeCount || (item.judgeOfficialIds || []).length,
      version: item.version || 0,
      firstSubmittedAt: item.firstSubmittedAt || null,
      timeText: util.formatDateTime(item.publishedAt || item.updatedAt || ''),
      snapshotRedBreakerId: snap.redBreakerId || ''
    }
  })
}

function decoratePreflight(res) {
  const battle = res.battle || {}
  const snapshot = res.snapshot || {}
  const rule = res.rule || null
  const breakers = (snapshot.breakers || []).map(function (b) {
    return {
      breakerId: b.breakerId,
      name: b.name,
      bibNo: b.bibNo || '',
      side: b.side === 'red' ? '红方' : b.side === 'blue' ? '蓝方' : '',
      sideClass: b.side === 'red' ? 'side-red' : b.side === 'blue' ? 'side-blue' : 'side-solo'
    }
  })
  const rounds = res.rounds || []
  return {
    battleType: battle.battleType || '',
    isVersus: battle.battleType === 'versus',
    battleLabel:
      '第 ' +
      (Number(battle.battleIndex) + 1) +
      ' 场 · ' +
      (BATTLE_TYPE[battle.battleType] || '场次') +
      (battle.phaseAlias ? ' · ' + battle.phaseAlias : ''),
    players: breakers,
    roundsText: rounds.length
      ? '计分轮：' +
        rounds
          .map(function (r) {
            return '第 ' + (Number(r.index) + 1) + ' 轮'
          })
          .join('、')
      : '尚未生成计分轮',
    ruleText: rule ? util.ruleSummary(rule) : '',
    ruleSourceLabel:
      res.ruleSource === 'config' ? '赛项配置规则' : res.ruleSource === 'default' ? '系统默认规则' : '',
    blockers: res.blockers || [],
    snapshotRed: snapshot.redBreakerId || '',
    snapshotBlue: snapshot.blueBreakerId || '',
    canSwap: battle.battleType === 'versus' && !!(snapshot.redBreakerId && snapshot.blueBreakerId)
  }
}

Page({
  data: {
    loading: true,
    refreshing: false,
    errorText: '',
    needMatchPick: false,
    matches: [],
    matchName: '',

    events: [],
    selectedEventId: '',
    phases: [],
    selectedPhaseId: '',
    battles: [],
    battlesLoading: false,
    selectedBattleId: '',

    ruleOptions: [],
    ruleLabels: [],
    ruleIndex: 0,
    ruleLabel: '',
    selectedRuleId: '',
    redOverride: '',
    dirty: false,

    preflight: null,
    preflightLoading: false,
    preflightError: '',
    judges: [],
    reviewers: [],
    selectedJudgeCount: 0,
    hasReviewer: true,

    battlePublication: null,
    publishedForBattle: false,
    draftId: '',
    canSave: false,
    canPublishDraft: false,
    canCancelDraft: false,

    publications: [],
    busy: false
  },

  onLoad(options) {
    const s = session.getSession()
    if (!s || !session.isTenantAdmin(s.role)) {
      bxToastAndBack()
      return
    }
    this.matchId = (options && options.matchId) || ''
    this.initialNav = {
      eventId: (options && options.eventId) || '',
      phaseId: (options && options.phaseId) || '',
      battleId: ''
    }
    if (this.matchId) {
      this.setData({ needMatchPick: false })
    } else {
      this.setData({ needMatchPick: true, loading: true })
    }
  },

  onShow() {
    if (this.started) return
    this.started = true
    if (this.matchId) {
      this.loadSetup(this.initialNav)
    } else {
      this.loadMatches()
    }
  },

  async loadMatches() {
    this.setData({ loading: true, errorText: '', refreshing: false })
    try {
      const res = await api.getMatches({ perPage: 50, currentPage: 1 })
      const list = ((res && res.data) || []).map(function (m) {
        return { id: m.id, name: m.name || '未命名赛事' }
      })
      this.setData({ matches: list, loading: false })
    } catch (err) {
      this.setData({ loading: false, errorText: util.errorText(err) })
    }
  },

  async onSelectMatch(event) {
    const id = event.currentTarget.dataset.id
    if (!id) return
    this.matchId = id
    this.setData({ needMatchPick: false })
    await this.loadSetup(null)
  },

  currentNav() {
    return {
      eventId: this.data.selectedEventId,
      phaseId: this.data.selectedPhaseId,
      battleId: this.data.selectedBattleId,
      ruleConfigId: this.data.selectedRuleId
    }
  },

  async loadSetup(nav) {
    if (!this.matchId) return
    this.setData({ loading: true, errorText: '', preflightError: '' })
    try {
      const setup = await judgeApi.getAdminSetup(this.matchId)
      this.eventsRaw = (setup.events || []).map(function (e) {
        return { id: e.id, name: e.name, phases: e.phases || [] }
      })
      const events = this.eventsRaw
      const selectedEventId =
        nav && events.some((e) => e.id === nav.eventId) ? nav.eventId : events[0] ? events[0].id : ''
      const publications = decoratePublications(setup.publications || [])
      this.setData({
        loading: false,
        refreshing: false,
        matchName: (setup.match && setup.match.name) || '',
        events: events.map((e) => ({ id: e.id, name: e.name, selected: e.id === selectedEventId })),
        selectedEventId: selectedEventId,
        publications: publications
      })
      await this.loadRules(selectedEventId, nav ? nav.ruleConfigId : '')
      const eventObj = events.find((e) => e.id === selectedEventId)
      const phases = ((eventObj && eventObj.phases) || []).map((p) => ({ id: p.id, name: p.name, type: p.type }))
      const selectedPhaseId =
        nav && phases.some((p) => p.id === nav.phaseId) ? nav.phaseId : phases[0] ? phases[0].id : ''
      this.setData({
        phases: phases.map((p) => ({ id: p.id, name: p.name, selected: p.id === selectedPhaseId })),
        selectedPhaseId: selectedPhaseId,
        selectedBattleId: '',
        battles: [],
        redOverride: '',
        dirty: false
      })
      this.clearPreflight()
      if (!selectedPhaseId) return
      await this.loadBattles(selectedPhaseId, nav ? nav.battleId : '', nav)
    } catch (err) {
      this.setData({
        loading: false,
        refreshing: false,
        errorText: util.errorText(err)
      })
      if (err && err.needLogin) util.showError(err)
    }
  },

  async loadRules(eventId, keepRuleId) {
    const options = [{ id: '', label: '自动匹配（最新配置或默认规则）' }]
    if (eventId) {
      try {
        const rows = await judgeApi.listRules(eventId)
        ;(rows || []).forEach(function (row) {
          options.push({
            id: row.id,
            label:
              (row.name || '评分规则') +
              ' · v' +
              (row.version || 1) +
              (row.phaseId ? ' · 阶段限定' : '')
          })
        })
      } catch (err) {
        if (err && err.needLogin) util.showError(err)
      }
    }
    const targetId = keepRuleId || ''
    let index = options.findIndex(function (o) {
      return o.id === targetId
    })
    if (index < 0) index = 0
    this.setData({
      ruleOptions: options,
      ruleLabels: options.map((o) => o.label),
      ruleIndex: index,
      selectedRuleId: options[index].id,
      ruleLabel: options[index].label
    })
  },

  applyRuleSelection(ruleId) {
    const options = this.data.ruleOptions || []
    let index = options.findIndex(function (o) {
      return o.id === (ruleId || '')
    })
    if (index < 0) index = 0
    if (!options[index]) return
    this.setData({
      ruleIndex: index,
      selectedRuleId: options[index].id,
      ruleLabel: options[index].label
    })
  },

  async loadBattles(phaseId, keepBattleId, nav) {
    this.setData({ battlesLoading: true, preflightError: '', battles: [] })
    try {
      const res = await judgeApi.getPhaseBattles(phaseId)
      const raw = (res && res.battles) || []
      const battles = raw.map(function (b) {
        return {
          id: b.id,
          label: '第 ' + (Number(b.index) + 1) + ' 场 · ' + (BATTLE_TYPE[b.type] || '场次'),
          sub: (b.phaseAlias ? b.phaseAlias + ' · ' : '') + (b.status || '')
        }
      })
      const keep =
        keepBattleId &&
        raw.some(function (b) {
          return b.id === keepBattleId
        })
          ? keepBattleId
          : ''
      this.setData({
        battlesLoading: false,
        battles: battles.map((b) => ({ id: b.id, label: b.label, sub: b.sub, selected: b.id === keep })),
        selectedBattleId: keep
      })
      if (!keep) {
        this.clearPreflight()
        this.setData({ redOverride: '' })
        return
      }
      this.syncSelectionFromPublication(keep, nav)
      await this.runPreflight(false)
    } catch (err) {
      this.setData({
        battlesLoading: false,
        battles: [],
        preflight: null,
        preflightError: util.errorText(err)
      })
      this.refreshFlags()
    }
  },

  syncSelectionFromPublication(battleId, nav) {
    const pubs = this.data.publications || []
    const pub = pubs.find(function (p) {
      return p.battleId === battleId && p.status !== 'cancelled'
    })
    if (pub) {
      this.applyRuleSelection(pub.ruleConfigId || '')
      this.setData({ redOverride: pub.snapshotRedBreakerId || '' })
      return
    }
    if (nav && nav.ruleConfigId !== undefined) {
      this.applyRuleSelection(nav.ruleConfigId || '')
      this.setData({ redOverride: '' })
      return
    }
    this.setData({ redOverride: '' })
  },

  clearPreflight() {
    this.setData({
      preflight: null,
      preflightLoading: false,
      preflightError: '',
      judges: [],
      reviewers: [],
      selectedJudgeCount: 0,
      battlePublication: null,
      publishedForBattle: false,
      draftId: '',
      canSave: false,
      canPublishDraft: false,
      canCancelDraft: false
    })
  },

  async runPreflight(preserveJudges) {
    const battleId = this.data.selectedBattleId
    if (!battleId) return
    this.setData({ preflightLoading: true, preflightError: '' })
    const prevChecked = {}
    ;(this.data.judges || []).forEach(function (j) {
      if (j.checked) prevChecked[j.officialId] = true
    })
    const pub = (this.data.publications || []).find(function (p) {
      return p.battleId === battleId && p.status !== 'cancelled'
    })
    const savedIds = {}
    if (pub) {
      ;(pub.judgeOfficialIds || []).forEach(function (id) {
        savedIds[id] = true
      })
    }
    try {
      const options = {}
      if (this.data.selectedRuleId) options.ruleConfigId = this.data.selectedRuleId
      if (this.data.redOverride) options.redBreakerId = this.data.redOverride
      const res = await judgeApi.preflightBattle(battleId, options)
      const judges = (res.eligibleJudges || []).map(function (j) {
        return {
          officialId: j.officialId,
          name: j.name,
          functionType: j.functionType,
          loginCode: j.loginCode || '',
          checked: preserveJudges ? !!prevChecked[j.officialId] : !!savedIds[j.officialId]
        }
      })
      const reviewers = (res.eligibleReviewers || []).map(function (j) {
        return {
          officialId: j.officialId,
          name: j.name,
          functionType: j.functionType,
          roleLabel: FUNCTION_LABEL[j.functionType] || j.functionType || '',
          loginCode: j.loginCode || ''
        }
      })
      this.setData({
        preflight: decoratePreflight(res),
        preflightLoading: false,
        judges: judges,
        reviewers: reviewers
      })
    } catch (err) {
      this.setData({
        preflight: null,
        preflightLoading: false,
        judges: [],
        reviewers: [],
        preflightError: util.errorText(err)
      })
      if (err && err.needLogin) util.showError(err)
    }
    this.refreshFlags()
  },

  refreshFlags() {
    const selected = this.data.selectedBattleId
    const pubs = this.data.publications || []
    let pub = null
    if (selected) {
      pub =
        pubs.find(function (p) {
          return p.battleId === selected && p.status !== 'cancelled'
        }) || null
    }
    const published = !!(pub && pub.status === 'published')
    const draft = pub && pub.status === 'draft' ? pub : null
    const pf = this.data.preflight
    const blockers = (pf && pf.blockers) || []
    const checkedCount = (this.data.judges || []).filter(function (j) {
      return j.checked
    }).length
    const reviewerCount = (this.data.reviewers || []).length
    const busy = !!this.data.busy
    const canSave = !!(
      selected &&
      pf &&
      !this.data.preflightLoading &&
      blockers.length === 0 &&
      checkedCount > 0 &&
      reviewerCount > 0 &&
      !published &&
      !(pub && pub.firstSubmittedAt) &&
      !busy
    )
    const canPublishDraft = !!(
      draft &&
      !this.data.dirty &&
      pf &&
      !this.data.preflightLoading &&
      blockers.length === 0 &&
      !busy
    )
    const canCancelDraft = !!(draft && !draft.firstSubmittedAt && !busy)
    this.setData({
      battlePublication: pub,
      selectedJudgeCount: checkedCount,
      hasReviewer: reviewerCount > 0,
      publishedForBattle: published,
      draftId: draft ? draft.id : '',
      canSave: canSave,
      canPublishDraft: canPublishDraft,
      canCancelDraft: canCancelDraft
    })
  },

  async onSelectEvent(event) {
    if (this.data.busy) return
    const id = event.currentTarget.dataset.id
    if (!id || id === this.data.selectedEventId) return
    this.setData({
      selectedEventId: id,
      events: (this.data.events || []).map(function (e) {
        return { id: e.id, name: e.name, selected: e.id === id }
      }),
      phases: [],
      selectedPhaseId: '',
      battles: [],
      selectedBattleId: '',
      redOverride: '',
      dirty: false
    })
    this.clearPreflight()
    await this.loadRules(id, '')
    const ev = (this.eventsRaw || []).find(function (e) {
      return e.id === id
    })
    const phases = ((ev && ev.phases) || []).map(function (p) {
      return { id: p.id, name: p.name, type: p.type }
    })
    const first = phases[0] ? phases[0].id : ''
    this.setData({
      phases: phases.map(function (p) {
        return { id: p.id, name: p.name, selected: p.id === first }
      }),
      selectedPhaseId: first
    })
    if (first) await this.loadBattles(first, '', null)
  },

  async onSelectPhase(event) {
    if (this.data.busy) return
    const id = event.currentTarget.dataset.id
    if (!id || id === this.data.selectedPhaseId) return
    this.setData({
      selectedPhaseId: id,
      phases: (this.data.phases || []).map(function (p) {
        return { id: p.id, name: p.name, selected: p.id === id }
      }),
      battles: [],
      selectedBattleId: '',
      redOverride: '',
      dirty: false
    })
    this.clearPreflight()
    await this.loadBattles(id, '', null)
  },

  async onSelectBattle(event) {
    if (this.data.busy) return
    const id = event.currentTarget.dataset.id
    if (!id || id === this.data.selectedBattleId) return
    this.setData({
      selectedBattleId: id,
      battles: (this.data.battles || []).map(function (b) {
        return { id: b.id, label: b.label, sub: b.sub, selected: b.id === id }
      }),
      dirty: false,
      redOverride: ''
    })
    this.clearPreflight()
    this.syncSelectionFromPublication(id, null)
    await this.runPreflight(false)
  },

  async onRuleChange(event) {
    if (this.data.busy || this.data.publishedForBattle) return
    const index = Number(event.detail.value)
    const option = (this.data.ruleOptions || [])[index]
    if (!option) return
    this.setData({
      ruleIndex: index,
      selectedRuleId: option.id,
      ruleLabel: option.label,
      dirty: true
    })
    if (this.data.selectedBattleId) await this.runPreflight(true)
    else this.refreshFlags()
  },

  async onSwapSides() {
    if (this.data.busy || this.data.publishedForBattle) return
    const pf = this.data.preflight
    if (!pf || !pf.canSwap) return
    const next = pf.snapshotBlue
    this.setData({ redOverride: next, dirty: true })
    await this.runPreflight(true)
  },

  onToggleJudge(event) {
    if (this.data.busy || this.data.publishedForBattle) return
    const id = event.currentTarget.dataset.id
    if (!id) return
    const judges = (this.data.judges || []).map(function (j) {
      if (j.officialId !== id) return j
      return {
        officialId: j.officialId,
        name: j.name,
        functionType: j.functionType,
        loginCode: j.loginCode,
        checked: !j.checked
      }
    })
    this.setData({ judges: judges, dirty: true })
    this.refreshFlags()
  },

  checkedJudgeIds() {
    return (this.data.judges || [])
      .filter(function (j) {
        return j.checked
      })
      .map(function (j) {
        return j.officialId
      })
  },

  async onSaveDraft() {
    if (this.data.busy) return
    if (!this.data.canSave) {
      const pf = this.data.preflight
      if (!this.data.selectedBattleId) ui.toast('请先选择场次')
      else if (pf && pf.blockers && pf.blockers.length) ui.toast(pf.blockers[0])
      else if (this.data.publishedForBattle) ui.toast('本场已经发布')
      else if (this.data.battlePublication && this.data.battlePublication.firstSubmittedAt) {
        ui.toast('本场已有评分提交，不能重新保存草稿')
      } else if (!this.data.selectedJudgeCount) ui.toast('请至少选择一名评分裁判')
      else if (!this.data.hasReviewer) ui.toast('缺少可用的独立裁判长或主评审')
      else ui.toast('当前场次不能保存发布草稿')
      return
    }
    const nav = this.currentNav()
    this.setData({ busy: true })
    this.refreshFlags()
    try {
      await judgeApi.saveDraftPublication({
        battleId: this.data.selectedBattleId,
        judgeOfficialIds: this.checkedJudgeIds(),
        ruleConfigId: this.data.selectedRuleId || null,
        redBreakerId: this.data.redOverride || null
      })
      this.setData({ busy: false, dirty: false })
      ui.toast('发布草稿已保存', 'success')
      await this.loadSetup(nav)
    } catch (err) {
      util.showError(err)
      this.setData({ busy: false })
      this.refreshFlags()
    }
  },

  publishConfirmText() {
    return '发布后裁判将在执裁工作台收到任务，且不能直接更换裁判名单。确定发布吗？'
  },

  async publishById(id) {
    if (!id || this.data.busy) return
    const ok = await ui.confirm(this.publishConfirmText(), '发布执裁任务')
    if (!ok) return
    const nav = this.currentNav()
    this.setData({ busy: true })
    this.refreshFlags()
    try {
      await judgeApi.publishPublication(id)
      this.setData({ busy: false })
      ui.toast('执裁任务已发布', 'success')
      await this.loadSetup(nav)
    } catch (err) {
      util.showError(err)
      this.setData({ busy: false })
      this.refreshFlags()
    }
  },

  async onPublishDraft() {
    if (!this.data.canPublishDraft) {
      if (this.data.dirty) ui.toast('有未保存的修改，请先保存草稿')
      else ui.toast('当前草稿不能发布')
      return
    }
    await this.publishById(this.data.draftId)
  },

  async onPublishPublication(event) {
    await this.publishById(event.currentTarget.dataset.id)
  },

  async cancelById(id) {
    if (!id || this.data.busy) return
    const ok = await ui.confirm('取消发布后裁判将无法继续评分；已有评分提交时不能取消。确定取消吗？', '取消发布')
    if (!ok) return
    const nav = this.currentNav()
    this.setData({ busy: true })
    this.refreshFlags()
    try {
      await judgeApi.cancelPublication(id)
      this.setData({ busy: false, dirty: false })
      ui.toast('已取消发布', 'success')
      await this.loadSetup(nav)
    } catch (err) {
      util.showError(err)
      this.setData({ busy: false })
      this.refreshFlags()
    }
  },

  async onCancelDraft() {
    await this.cancelById(this.data.draftId)
  },

  async onCancelPublication(event) {
    await this.cancelById(event.currentTarget.dataset.id)
  },

  onPullDown() {
    this.setData({ refreshing: true })
    if (this.matchId) this.loadSetup(this.currentNav())
    else this.loadMatches()
  },

  onRefresh() {
    this.onPullDown()
  },

  onRetry() {
    if (this.data.needMatchPick) this.loadMatches()
    else this.loadSetup(this.currentNav())
  },

  onBack() {
    util.backOr('/pages/me/me')
  },

  onOpenAdvancement() {
    if (!this.matchId) {
      wx.navigateTo({ url: '/packages/judge/pages/advancement/advancement' })
      return
    }
    const name = this.data.matchName || ''
    wx.navigateTo({
      url:
        '/packages/judge/pages/advancement/advancement?matchId=' +
        encodeURIComponent(this.matchId) +
        (name ? '&matchName=' + encodeURIComponent(name) : '')
    })
  },

  onOpenEventManage() {
    if (!this.matchId) {
      ui.toast('请先选择赛事')
      return
    }
    wx.navigateTo({ url: '/packages/admin/pages/event-manage/event-manage?matchId=' + this.matchId })
  },

  onOpenPhaseManage() {
    if (!this.matchId) {
      ui.toast('请先选择赛事')
      return
    }
    const eventId = this.data.selectedEventId || ''
    wx.navigateTo({
      url:
        '/packages/admin/pages/phase-manage/phase-manage?matchId=' +
        this.matchId +
        (eventId ? '&eventId=' + encodeURIComponent(eventId) : '')
    })
  },

  onOpenScheduleManage() {
    if (!this.matchId) {
      ui.toast('请先选择赛事')
      return
    }
    wx.navigateTo({ url: '/packages/admin/pages/schedule-manage/schedule-manage?matchId=' + this.matchId })
  },

  onOpenOfficialsManage() {
    if (!this.matchId) {
      ui.toast('请先选择赛事')
      return
    }
    wx.navigateTo({ url: '/packages/admin/pages/officials-manage/officials-manage?matchId=' + this.matchId })
  }
})

function bxToastAndBack() {
  ui.toast('仅租户管理员可发布执裁任务')
  setTimeout(function () {
    wx.reLaunch({ url: '/pages/me/me' })
  }, 600)
}
