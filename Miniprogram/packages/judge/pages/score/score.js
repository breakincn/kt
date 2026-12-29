const judgeApi = require('../../../../utils/judge-api')
const session = require('../../../../utils/session')
const util = require('../../common/util')
const scoring = require('../../common/scoring')

const PAGE_SIZE = 4

function uncertainError(err) {
  if (!err) return true
  if (err.businessCode === 'NETWORK_ERROR' || err.businessCode === 'CLOUD_RUN_ERROR') return true
  return !err.statusCode || err.statusCode >= 500
}

Page({
  data: {
    landscape: true,
    loading: true,
    errorText: '',
    blocked: false,
    blockedText: '',
    mode: '',
    modeLabel: '',
    ruleText: '',
    titleText: '',
    roundLabel: '',
    participants: [],
    canEdit: false,
    locked: true,
    dirty: false,
    submitting: false,
    pendingRetry: false,
    retryText: '',
    validationText: '',
    audition: { page: 0, pageCount: 1, pageAthletes: [], hasPrev: false, hasNext: false, total: 0 },
    versus: {
      dims: [],
      redName: '',
      blueName: '',
      redScore: '0.00',
      blueScore: '0.00',
      marginText: '0.00',
      leadText: '平分',
      outcome: 'tie',
      redDeduction: 'none',
      blueDeduction: 'none',
      deductionOptions: [],
      redOptions: [],
      blueOptions: []
    },
    vote: { breakers: [], selectedBreakerId: '', selectedName: '' },
    pad: {
      visible: false,
      title: '',
      initialTick: 0,
      minTick: 0,
      maxTick: 100,
      stepTick: 1,
      scale: 10,
      decimals: 2,
      allowNegative: false,
      targetBreakerId: '',
      targetDimKey: ''
    },
    showSummary: false,
    summaryRows: []
  },

  onLoad(options) {
    const s = session.getSession()
    if (!s || !session.isJudge(s.role)) {
      wx.reLaunch({ url: '/pages/login/login' })
      return
    }
    this.userId = s.userId
    this.taskId = (options && options.taskId) || ''
    this.requestKey = ''
    this.completed = false
    this.auditionState = null
    this.versusState = null
    this.voteState = { selectedBreakerId: '' }
    if (!this.taskId) {
      this.setData({ loading: false, blocked: true, blockedText: '缺少任务 ID' })
    }
  },

  onShow() {
    util.watchOrientation(this)
    try {
      wx.setKeepScreenOn({ keepScreenOn: true })
    } catch (e) {
      // ignore
    }
    if (this.taskId) this.loadTask()
  },

  onHide() {
    this.persistDraft()
    try {
      wx.setKeepScreenOn({ keepScreenOn: false })
    } catch (e) {
      // ignore
    }
  },

  onUnload() {
    util.unwatchOrientation(this)
    this.persistDraft()
    try {
      wx.setKeepScreenOn({ keepScreenOn: false })
      if (wx.disableAlertBeforeUnload) wx.disableAlertBeforeUnload()
    } catch (e) {
      // ignore
    }
  },

  async loadTask() {
    this.setData({ loading: true, errorText: '' })
    try {
      const detail = await judgeApi.getTask(this.taskId)
      this.detail = detail
      this.rule = detail.publication.rule
      this.snapshot = detail.publication.snapshot
      this.baseRevision = Number(detail.task.currentRevision) || 0
      this.localDraftKey =
        'tb_judge_draft:' +
        this.userId +
        ':' +
        this.taskId +
        ':' +
        detail.publication.snapshot.roundId +
        ':' +
        this.baseRevision
      if (!detail.canScore) {
        if (
          detail.task.isAbsent ||
          ['submitted', 'locked', 'confirmed'].indexOf(detail.task.state) >= 0
        ) {
          this.clearDraft()
        }
        this.setData({
          loading: false,
          blocked: true,
          blockedText: detail.task.isAbsent
            ? '本场已登记裁判缺席，不能录入评分'
            : detail.blocks && detail.blocks.length
              ? detail.blocks.join('；')
              : '当前状态不能录入评分：' + util.taskStateLabel(detail.task.state)
        })
        return
      }
      const prefill =
        detail.latestCard && detail.latestCard.status === 'returned' ? detail.latestCard.input : null
      this.initState(prefill)
      this.restoreDraft()
      this.setCommonData(detail)
      this.rebuild()
      this.setData({ loading: false, blocked: false, canEdit: true })
      this.updateLocked()
      if (this.data.dirty || this.data.pendingRetry) this.enableUnloadAlert()
    } catch (err) {
      this.setData({ loading: false, errorText: util.errorText(err) })
      if (err && err.needLogin) util.showError(err)
    }
  },

  setCommonData(detail) {
    const snapshot = detail.publication.snapshot
    const rule = this.rule
    const breakers = snapshot.breakers || []
    const participants = breakers.map(function (b) {
      return {
        breakerId: b.breakerId,
        name: b.name,
        bibNo: b.bibNo,
        side: util.sideLabel(b.side),
        sideClass: b.side === 'red' ? 'side-red' : b.side === 'blue' ? 'side-blue' : 'side-solo'
      }
    })
    this.setData({
      mode: rule.mode,
      modeLabel: util.modeLabel(rule.mode),
      ruleText: util.ruleSummary(rule),
      titleText: (snapshot.eventName || '赛事项目') + ' · ' + (snapshot.phaseName || '阶段'),
      roundLabel: '第 ' + (Number(snapshot.battleIndex) + 1) + ' 场 · 计分轮 ' + ((snapshot.roundIndex || 0) + 1),
      participants: participants
    })
  },

  initState(prefill) {
    const rule = this.rule
    const breakers = this.snapshot.breakers || []
    if (rule.mode === 'audition') {
      this.auditionState = {
        athletes: breakers.map(function (breaker) {
          const values = {}
          const touched = {}
          rule.dimensions.forEach(function (dim) {
            const priorAthlete =
              prefill && prefill.athletes
                ? prefill.athletes.find(function (item) {
                    return item.breakerId === breaker.breakerId
                  })
                : null
            const prior = priorAthlete && priorAthlete.values ? priorAthlete.values[dim.key] : undefined
            if (typeof prior === 'number' && Number.isFinite(prior)) {
              values[dim.key] = prior
              touched[dim.key] = true
            } else {
              values[dim.key] = Number(dim.minTick)
              touched[dim.key] = false
            }
          })
          return { breakerId: breaker.breakerId, name: breaker.name, bibNo: breaker.bibNo, values: values, touched: touched }
        })
      }
    } else if (rule.mode === 'versus') {
      const values = {}
      const touched = {}
      rule.dimensions.forEach(function (dim) {
        const prior =
          prefill && prefill.dimensions && typeof prefill.dimensions[dim.key] === 'number'
            ? prefill.dimensions[dim.key]
            : undefined
        values[dim.key] = typeof prior === 'number' ? prior : 0
        touched[dim.key] = typeof prior === 'number'
      })
      this.versusState = {
        values: values,
        touched: touched,
        redDeduction: (prefill && prefill.redDeduction) || 'none',
        blueDeduction: (prefill && prefill.blueDeduction) || 'none'
      }
    } else {
      this.voteState = { selectedBreakerId: (prefill && prefill.breakerId) || '' }
    }
  },

  restoreDraft() {
    try {
      const draft = wx.getStorageSync(this.localDraftKey)
      if (!draft || draft.mode !== this.rule.mode) return
      if (this.rule.mode === 'audition' && draft.auditionState) this.auditionState = draft.auditionState
      if (this.rule.mode === 'versus' && draft.versusState) this.versusState = draft.versusState
      if (this.rule.mode === 'vote' && draft.voteState) this.voteState = draft.voteState
      if (draft.requestKey) {
        this.requestKey = draft.requestKey
        this.setData({
          pendingRetry: true,
          retryText: '上次提交结果待确认，请直接重试，分数已锁定。'
        })
      }
      if (draft.dirty) this.setData({ dirty: true })
    } catch (e) {
      // ignore draft read failures
    }
  },

  persistDraft() {
    if (!this.localDraftKey || this.completed || !this.data.canEdit) return
    try {
      wx.setStorageSync(this.localDraftKey, {
        mode: this.rule.mode,
        auditionState: this.auditionState,
        versusState: this.versusState,
        voteState: this.voteState,
        requestKey: this.requestKey,
        dirty: this.data.dirty,
        savedAt: Date.now()
      })
    } catch (e) {
      // storage full or unavailable
    }
  },

  clearDraft() {
    try {
      wx.removeStorageSync(this.localDraftKey)
    } catch (e) {
      // ignore
    }
  },

  enableUnloadAlert() {
    try {
      if (wx.enableAlertBeforeUnload) {
        wx.enableAlertBeforeUnload({ message: '评分尚未提交，退出后可继续编辑本机草稿。' })
      }
    } catch (e) {
      // ignore
    }
  },

  markDirty() {
    if (!this.data.dirty) {
      this.setData({ dirty: true })
    }
    this.enableUnloadAlert()
    if (this._draftTimer) clearTimeout(this._draftTimer)
    this._draftTimer = setTimeout(() => {
      this._draftTimer = null
      this.persistDraft()
    }, 250)
  },

  updateLocked() {
    this.setData({ locked: !this.data.canEdit || this.data.pendingRetry || this.data.submitting })
  },

  context() {
    return {
      battleId: this.snapshot.battleId,
      type: this.snapshot.battleType,
      breakers: (this.snapshot.breakers || []).map(function (b) {
        return { breakerId: b.breakerId, name: b.name }
      }),
      redBreakerId: this.snapshot.redBreakerId,
      blueBreakerId: this.snapshot.blueBreakerId
    }
  },

  rebuild() {
    const mode = this.rule.mode
    if (mode === 'audition') this.buildAuditionView()
    else if (mode === 'versus') this.buildVersusView()
    else this.buildVoteView()
    this.updateLocked()
  },

  buildAuditionView() {
    const rule = this.rule
    const state = this.auditionState
    const total = state.athletes.length
    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
    let page = Number(this.data.audition.page) || 0
    if (page >= pageCount) page = pageCount - 1
    if (page < 0) page = 0
    const previewInput = {
      mode: 'audition',
      athletes: state.athletes.map(function (a) {
        return { breakerId: a.breakerId, values: a.values }
      })
    }
    const computed = scoring.evaluateCard(rule, this.context(), previewInput)
    const scoreMap = {}
    ;(computed.rows || []).forEach(function (row) {
      scoreMap[row.breakerId] = row.score
    })
    const start = page * PAGE_SIZE
    const pageAthletes = state.athletes.slice(start, start + PAGE_SIZE).map(function (athlete) {
      let allTouched = true
      const dims = rule.dimensions.map(function (dim) {
        const touched = !!athlete.touched[dim.key]
        if (!touched) allTouched = false
        return {
          key: dim.key,
          name: dim.name,
          tick: Number(athlete.values[dim.key]),
          minTick: dim.minTick,
          maxTick: dim.maxTick,
          stepTick: dim.stepTick,
          scale: rule.scale,
          decimals: rule.decimals,
          touched: touched
        }
      })
      const score = scoreMap[athlete.breakerId]
      return {
        breakerId: athlete.breakerId,
        name: athlete.name,
        bibNo: athlete.bibNo,
        dims: dims,
        allTouched: allTouched,
        scoreText: Number(score || 0).toFixed(rule.decimals)
      }
    })
    this.setData({
      audition: {
        page: page,
        pageCount: pageCount,
        total: total,
        hasPrev: page > 0,
        hasNext: page < pageCount - 1,
        pageAthletes: pageAthletes
      }
    })
  },

  buildVersusView() {
    const rule = this.rule
    const state = this.versusState
    const input = {
      mode: 'versus',
      dimensions: state.values,
      redDeduction: state.redDeduction,
      blueDeduction: state.blueDeduction
    }
    const computed = scoring.evaluateCard(rule, this.context(), input)
    const scale = Number(rule.scale) || 1
    const dims = rule.dimensions.map(function (dim) {
      return {
        key: dim.key,
        name: dim.name,
        tick: Number(state.values[dim.key]),
        minTick: dim.minTick,
        maxTick: dim.maxTick,
        stepTick: dim.stepTick,
        scale: scale,
        decimals: rule.decimals,
        touched: !!state.touched[dim.key]
      }
    })
    const ded = rule.deductions || {}
    const deductionOptions = [
      { key: 'none', label: '无', active: false },
      { key: 'mild', label: '轻微 -' + (Number(ded.mildTick || 0) / scale).toFixed(1), active: false },
      { key: 'moderate', label: '中等 -' + (Number(ded.moderateTick || 0) / scale).toFixed(1), active: false },
      { key: 'severe', label: '严重 -' + (Number(ded.severeTick || 0) / scale).toFixed(1), active: false }
    ]
    const redName = (this.snapshot.breakers.find((b) => b.side === 'red') || {}).name || '红方'
    const blueName = (this.snapshot.breakers.find((b) => b.side === 'blue') || {}).name || '蓝方'
    const margin = Number(computed.margin)
    const marginText = (margin > 0 ? '+' : '') + margin.toFixed(rule.decimals)
    const leadText =
      computed.outcome === 'tie'
        ? '平分'
        : computed.outcome === 'red'
          ? '红方领先 ' + Math.abs(margin).toFixed(rule.decimals)
          : '蓝方领先 ' + Math.abs(margin).toFixed(rule.decimals)
    this.setData({
      versus: {
        dims: dims,
        redName: redName,
        blueName: blueName,
        redScore: Number(computed.redScore).toFixed(rule.decimals),
        blueScore: Number(computed.blueScore).toFixed(rule.decimals),
        marginText: marginText,
        leadText: leadText,
        outcome: computed.outcome,
        redDeduction: state.redDeduction,
        blueDeduction: state.blueDeduction,
        redOptions: deductionOptions.map(function (o) {
          return Object.assign({}, o, { active: o.key === state.redDeduction })
        }),
        blueOptions: deductionOptions.map(function (o) {
          return Object.assign({}, o, { active: o.key === state.blueDeduction })
        })
      }
    })
  },

  buildVoteView() {
    const state = this.voteState
    const breakers = (this.snapshot.breakers || []).map(function (b) {
      return {
        breakerId: b.breakerId,
        name: b.name,
        bibNo: b.bibNo,
        side: util.sideLabel(b.side),
        sideClass: b.side === 'red' ? 'side-red' : b.side === 'blue' ? 'side-blue' : 'side-solo',
        selected: b.breakerId === state.selectedBreakerId
      }
    })
    const selected = breakers.find((b) => b.selected)
    this.setData({
      vote: {
        breakers: breakers,
        selectedBreakerId: state.selectedBreakerId,
        selectedName: selected ? selected.name : ''
      }
    })
  },

  onRulerChange(event) {
    if (this.data.locked || this.data.pendingRetry) return
    const tick = Number(event.detail.value)
    const dimKey = event.currentTarget.dataset.dim
    if (!dimKey) return
    if (this.rule.mode === 'audition') {
      const breakerId = event.currentTarget.dataset.athlete
      const athlete = this.auditionState.athletes.find((a) => a.breakerId === breakerId)
      if (!athlete) return
      athlete.values[dimKey] = tick
      athlete.touched[dimKey] = true
    } else if (this.rule.mode === 'versus') {
      this.versusState.values[dimKey] = tick
      this.versusState.touched[dimKey] = true
    }
    this.setData({ validationText: '' })
    this.rebuild()
    this.markDirty()
  },

  onRulerEdit(event) {
    if (this.data.locked || this.data.pendingRetry) return
    const dimKey = event.currentTarget.dataset.dim
    const breakerId = event.currentTarget.dataset.athlete || ''
    const dim = this.rule.dimensions.find((d) => d.key === dimKey)
    if (!dim) return
    let tick = 0
    let title = dim.name
    if (this.rule.mode === 'audition') {
      const athlete = this.auditionState.athletes.find((a) => a.breakerId === breakerId)
      if (!athlete) return
      tick = athlete.values[dimKey]
      title = athlete.name + ' · ' + dim.name
    } else {
      tick = this.versusState.values[dimKey]
    }
    this.setData({
      pad: {
        visible: true,
        title: title,
        initialTick: Number(tick),
        minTick: dim.minTick,
        maxTick: dim.maxTick,
        stepTick: dim.stepTick,
        scale: this.rule.scale,
        decimals: this.rule.decimals,
        allowNegative: this.rule.mode === 'versus',
        targetBreakerId: breakerId,
        targetDimKey: dimKey
      }
    })
  },

  onPadCancel() {
    this.setData({ 'pad.visible': false })
  },

  onPadConfirm(event) {
    if (this.data.locked) return
    const pad = this.data.pad
    const tick = Number(event.detail.tick)
    if (this.rule.mode === 'audition') {
      const athlete = this.auditionState.athletes.find((a) => a.breakerId === pad.targetBreakerId)
      if (athlete) {
        athlete.values[pad.targetDimKey] = tick
        athlete.touched[pad.targetDimKey] = true
      }
    } else if (this.rule.mode === 'versus') {
      this.versusState.values[pad.targetDimKey] = tick
      this.versusState.touched[pad.targetDimKey] = true
    }
    this.setData({ 'pad.visible': false, validationText: '' })
    this.rebuild()
    this.markDirty()
  },

  onAuditionPage(event) {
    const delta = Number(event.currentTarget.dataset.delta) || 0
    const next = Math.max(0, Math.min(this.data.audition.pageCount - 1, this.data.audition.page + delta))
    if (next === this.data.audition.page) return
    this.setData({ 'audition.page': next })
    this.buildAuditionView()
  },

  onSetDeduction(event) {
    if (this.data.locked) return
    const side = event.currentTarget.dataset.side
    const level = event.currentTarget.dataset.level
    if (side === 'red') this.versusState.redDeduction = level
    if (side === 'blue') this.versusState.blueDeduction = level
    this.buildVersusView()
    this.markDirty()
  },

  onVote(event) {
    if (this.data.locked) return
    const breakerId = event.currentTarget.dataset.id
    this.voteState.selectedBreakerId = breakerId || ''
    this.setData({ validationText: '' })
    this.buildVoteView()
    this.markDirty()
  },

  validateAndBuildInput() {
    const rule = this.rule
    if (rule.mode === 'audition') {
      const missing = []
      this.auditionState.athletes.forEach((athlete) => {
        rule.dimensions.forEach((dim) => {
          if (!athlete.touched[dim.key]) missing.push(athlete.name)
        })
      })
      if (missing.length) {
        const unique = missing.filter((name, index) => missing.indexOf(name) === index)
        return { error: '还有选手评分未确认：' + unique.slice(0, 4).join('、') + (unique.length > 4 ? ' 等' : '') }
      }
      return {
        input: {
          mode: 'audition',
          athletes: this.auditionState.athletes.map(function (athlete) {
            return { breakerId: athlete.breakerId, values: Object.assign({}, athlete.values) }
          })
        }
      }
    }
    if (rule.mode === 'versus') {
      const missingDims = rule.dimensions.filter((dim) => !this.versusState.touched[dim.key])
      if (missingDims.length) {
        return { error: '还有维度未确认评分：' + missingDims.map((d) => d.name).join('、') }
      }
      const dimensions = {}
      rule.dimensions.forEach((dim) => {
        dimensions[dim.key] = Number(this.versusState.values[dim.key])
      })
      return {
        input: {
          mode: 'versus',
          dimensions: dimensions,
          redDeduction: this.versusState.redDeduction,
          blueDeduction: this.versusState.blueDeduction
        }
      }
    }
    if (!this.voteState.selectedBreakerId) return { error: '请选择本场胜者后再提交' }
    return { input: { mode: 'vote', breakerId: this.voteState.selectedBreakerId } }
  },

  onOpenSummary() {
    if (this.data.locked) return
    const result = this.validateAndBuildInput()
    if (result.error) {
      this.setData({ validationText: result.error })
      wx.showToast({ title: result.error, icon: 'none' })
      return
    }
    this.pendingInput = result.input
    const digits = Number.isInteger(this.rule.decimals) ? this.rule.decimals : 2
    const summaryRows = []
    if (this.rule.mode === 'audition') {
      const preview = scoring.evaluateCard(this.rule, this.context(), result.input)
      const names = {}
      this.snapshot.breakers.forEach(function (b) {
        names[b.breakerId] = b.name
      })
      preview.rows.forEach(function (row) {
        summaryRows.push({ label: names[row.breakerId] || row.breakerId, value: Number(row.score).toFixed(digits) + ' 分' })
      })
    } else if (this.rule.mode === 'versus') {
      const preview = scoring.evaluateCard(this.rule, this.context(), result.input)
      summaryRows.push({ label: '红方 ' + this.data.versus.redName, value: Number(preview.redScore).toFixed(digits) })
      summaryRows.push({ label: '蓝方 ' + this.data.versus.blueName, value: Number(preview.blueScore).toFixed(digits) })
      summaryRows.push({ label: '净胜', value: this.data.versus.marginText + '（' + this.data.versus.leadText + '）' })
      summaryRows.push({
        label: '行为扣分',
        value: '红 ' + util.deductionLabel(this.versusState.redDeduction) + ' / 蓝 ' + util.deductionLabel(this.versusState.blueDeduction)
      })
    } else {
      summaryRows.push({ label: '选择胜者', value: this.data.vote.selectedName })
    }
    this.setData({ showSummary: true, summaryRows: summaryRows, validationText: '' })
  },

  onCloseSummary() {
    this.setData({ showSummary: false })
  },

  async onConfirmSubmit() {
    if (this.data.submitting) return
    this.setData({ showSummary: false })
    await this.performSubmit()
  },

  async onRetrySubmit() {
    if (this.data.submitting || !this.requestKey) return
    await this.performSubmit()
  },

  async performSubmit() {
    const result = this.validateAndBuildInput()
    if (result.error) {
      if (!this.data.pendingRetry) this.setData({ validationText: result.error })
      return
    }
    if (!this.requestKey) this.requestKey = util.idempotencyKey('card')
    const payload = {
      roundId: this.snapshot.roundId,
      input: result.input,
      idempotencyKey: this.requestKey
    }
    this.setData({ submitting: true, validationText: '' })
    this.updateLocked()
    this.persistDraft()
    try {
      await judgeApi.submitCard(this.taskId, payload)
      this.completed = true
      this.clearDraft()
      try {
        if (wx.disableAlertBeforeUnload) wx.disableAlertBeforeUnload()
      } catch (e) {
        // ignore
      }
      wx.showToast({ title: '评分已提交', icon: 'success' })
      setTimeout(() => {
        util.backOr('/packages/judge/pages/task/task?taskId=' + encodeURIComponent(this.taskId))
      }, 500)
    } catch (err) {
      if (uncertainError(err)) {
        this.setData({
          pendingRetry: true,
          retryText: '提交结果待确认，请直接点“重试提交”。分数已锁定，避免重复或冲突。'
        })
        this.enableUnloadAlert()
        this.persistDraft()
      } else {
        this.requestKey = ''
        this.setData({
          pendingRetry: false,
          retryText: '',
          validationText: util.errorText(err)
        })
        this.persistDraft()
      }
      if (err && err.needLogin) util.showError(err)
    } finally {
      this.setData({ submitting: false })
      this.updateLocked()
    }
  },

  onBack() {
    if (this.data.submitting) return
    util.backOr('/packages/judge/pages/task/task?taskId=' + encodeURIComponent(this.taskId))
  },

  noop() {}
})
