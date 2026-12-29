const judgeApi = require('../../../../utils/judge-api')
const session = require('../../../../utils/session')
const ui = require('../../../../utils/ui')
const util = require('../../common/util')

function computedSummary(computed, names, decimals) {
  const rows = []
  if (!computed) return rows
  const digits = Number.isInteger(decimals) ? decimals : 2
  if (computed.mode === 'audition') {
    ;(computed.rows || []).forEach(function (row) {
      rows.push({ label: names[row.breakerId] || row.breakerId, value: Number(row.score).toFixed(digits) })
    })
  } else if (computed.mode === 'versus') {
    rows.push({ label: '红方 ' + (names[computed.redBreakerId] || ''), value: Number(computed.redScore).toFixed(digits) })
    rows.push({ label: '蓝方 ' + (names[computed.blueBreakerId] || ''), value: Number(computed.blueScore).toFixed(digits) })
    rows.push({
      label: '净胜',
      value: (computed.margin > 0 ? '+' : '') + Number(computed.margin).toFixed(digits)
    })
  } else if (computed.mode === 'vote') {
    rows.push({ label: '投给', value: names[computed.breakerId] || computed.breakerId })
  }
  return rows
}

Page({
  data: {
    loading: true,
    errorText: '',
    publicationId: '',
    acting: false,
    titleText: '',
    stateLabel: '',
    stateClass: '',
    ruleText: '',
    modeLabel: '',
    progress: { submitted: 0, total: 0, absent: 0 },
    participants: [],
    tasks: [],
    blockers: [],
    previewRows: [],
    outcomeText: '',
    canReview: false,
    latestStatus: '',
    needTieDecision: false,
    tieOptions: [],
    tieChoice: '',
    tieReason: '',
    canConfirm: false,
    corrections: [],
    replacementJudges: [],
    correctionModal: {
      visible: false,
      taskId: '',
      targetJudgeName: '',
      replacementOfficialId: '',
      reason: ''
    },
    supportsRanking: false,
    groupId: '',
    ranking: {
      loaded: false,
      loading: false,
      error: '',
      rows: [],
      blockers: [],
      blockingBlockers: [],
      tieGroups: [],
      latestStatus: '',
      version: 0
    }
  },

  onLoad(options) {
    const s = session.getSession()
    if (!s || !session.isReviewer(s.role)) {
      wx.reLaunch({ url: '/pages/login/login' })
      return
    }
    this.publicationId = (options && options.publicationId) || ''
    if (!this.publicationId) {
      this.setData({ loading: false, errorText: '缺少发布记录 ID' })
    }
    this.setData({ publicationId: this.publicationId })
  },

  onShow() {
    if (this.publicationId) this.load()
  },

  async load() {
    this.setData({ loading: true, errorText: '' })
    try {
      const detail = await judgeApi.getReviewDetail(this.publicationId)
      this.detail = detail
      this.build(detail)
    } catch (err) {
      this.setData({ loading: false, errorText: util.errorText(err) })
      if (err && err.needLogin) util.showError(err)
    }
  },

  build(detail) {
    const publication = detail.publication || {}
    const snapshot = publication.snapshot || {}
    const rule = publication.rule || {}
    const names = {}
    const participants = (snapshot.breakers || []).map(function (b) {
      names[b.breakerId] = b.name
      return {
        breakerId: b.breakerId,
        name: b.name,
        bibNo: b.bibNo,
        side: util.sideLabel(b.side),
        sideClass: b.side === 'red' ? 'side-red' : b.side === 'blue' ? 'side-blue' : 'side-solo'
      }
    })
    const latest = detail.latestResult
    const latestStatus = latest ? latest.status : ''
    const locked = latestStatus === 'locked'
    const confirmed = latestStatus === 'confirmed'
    const canReview = !!detail.canReview
    const blockers = detail.blockers || []
    const nonTieBlockers = blockers.filter(function (b) {
      return b.code !== 'TIE_UNRESOLVED'
    })
    const needTieDecision = blockers.some(function (b) {
      return b.code === 'TIE_UNRESOLVED'
    })

    const CORRECTION_STATUS = {
      requested: { label: '待复核', cls: 'j-chip-yellow' },
      approved: { label: '已批准·待重提', cls: 'j-chip-blue' },
      resubmitted: { label: '已重提·待确认', cls: 'j-chip-blue' },
      applied: { label: '已应用', cls: 'j-chip-green' },
      rejected: { label: '已驳回', cls: 'j-chip-red' }
    }
    const selfId = (session.getSession() || {}).userId || ''
    const corrections = (detail.corrections || []).map(function (item) {
      const meta = CORRECTION_STATUS[item.status] || { label: item.status || '', cls: '' }
      return {
        id: item.id,
        taskId: item.taskId,
        status: item.status,
        statusLabel: meta.label,
        statusClass: meta.cls,
        reason: item.reason || '',
        targetJudgeName: item.targetJudgeName || '',
        replacementOfficialId: item.replacementOfficialId || '',
        replacementJudgeName: item.replacementJudgeName || '',
        requestedByUserId: item.requestedByUserId || '',
        isOwnRequest: item.requestedByUserId === selfId,
        requestedByName: item.requestedByName || '',
        requestedAtText: util.formatDateTime(item.requestedAt),
        reviewedByName: item.reviewedByName || '',
        reviewedAtText: util.formatDateTime(item.reviewedAt),
        reviewNote: item.reviewNote || '',
        appliedAtText: util.formatDateTime(item.appliedAt),
        canApprove: !!item.canApprove
      }
    })
    const activeCorrection = corrections.find(function (item) {
      return ['requested', 'approved', 'resubmitted'].indexOf(item.status) >= 0
    })
    const replacementJudges = (detail.replacementJudges || []).map(function (item) {
      return { officialId: item.officialId, name: item.name || '' }
    })

    const tasks = (detail.tasks || []).map(function (task) {
      const card = task.latestCard
      const cardSummary = computedSummary(card && card.status === 'submitted' ? card.computed : null, names, rule.decimals)
      let cardLabel = '未提交'
      if (task.isAbsent) cardLabel = '已记缺席'
      else if (card && card.status === 'submitted') cardLabel = '第 ' + card.revision + ' 版已提交'
      else if (card && card.status === 'returned') cardLabel = '第 ' + card.revision + ' 版已退回'
      return {
        id: task.id,
        judgeName: task.judgeName,
        status: task.status,
        isAbsent: task.isAbsent,
        absenceReason: task.absenceReason || '',
        cardLabel: cardLabel,
        cardSummary: cardSummary,
        returnReason: card && card.status === 'returned' ? card.returnReason : '',
        canReturn: canReview && task.status === 'submitted' && !locked,
        canAbsence: canReview && !locked && !confirmed && task.status !== 'submitted' && !task.isAbsent,
        canRestore: canReview && !locked && !confirmed && task.isAbsent,
        canCorrect: canReview && locked && !activeCorrection && task.status === 'submitted' && !task.isAbsent
      }
    })

    let outcomeText = ''
    const previewRows = []
    if (detail.preview) {
      const aggregate = detail.preview
      const digits = Number.isInteger(rule.decimals) ? rule.decimals : 2
      if (aggregate.mode === 'audition') {
        ;(aggregate.rows || []).forEach(function (row) {
          previewRows.push({
            label: names[row.breakerId] || row.breakerId,
            value: Number(row.score).toFixed(digits) + ' 分',
            rank: ''
          })
        })
        if (aggregate.outcome && aggregate.outcome.tie) outcomeText = '最高分并列（排名阶段需裁决）'
      } else if (aggregate.mode === 'versus') {
        ;(aggregate.rows || []).forEach(function (row) {
          previewRows.push({
            label: names[row.breakerId] || row.breakerId,
            value: Number(row.score).toFixed(digits),
            rank: ''
          })
        })
        const outcome = aggregate.versus ? aggregate.versus.outcome : aggregate.outcome && aggregate.outcome.tie ? 'tie' : ''
        outcomeText =
          outcome === 'tie'
            ? '当前为并列，需要裁决'
            : outcome === 'red'
              ? '红方胜' + (aggregate.outcome && aggregate.outcome.winnerBreakerIds && aggregate.outcome.winnerBreakerIds.length ? '（' + names[aggregate.outcome.winnerBreakerIds[0]] + '）' : '')
              : outcome === 'blue'
                ? '蓝方胜' + (aggregate.outcome && aggregate.outcome.winnerBreakerIds && aggregate.outcome.winnerBreakerIds.length ? '（' + names[aggregate.outcome.winnerBreakerIds[0]] + '）' : '')
                : ''
      } else if (aggregate.mode === 'vote') {
        ;(aggregate.rows || []).forEach(function (row) {
          previewRows.push({
            label: names[row.breakerId] || row.breakerId,
            value: Number(row.score).toString() + ' 票',
            rank: ''
          })
        })
        const winners = (aggregate.outcome && aggregate.outcome.winnerBreakerIds) || []
        outcomeText = aggregate.outcome && aggregate.outcome.tie ? '票数并列，需要裁决' : '得票最高：' + winners.map((id) => names[id] || id).join('、')
      }
    }

    const tieOptions = []
    if (rule.mode !== 'audition') {
      tieOptions.push({ value: 'draw', label: '允许平局' })
      ;(snapshot.breakers || []).forEach(function (b) {
        tieOptions.push({
          value: b.breakerId,
          label: (b.side === 'red' ? '红方 ' : b.side === 'blue' ? '蓝方 ' : '') + b.name + ' 胜'
        })
      })
    }

    let stateLabel = '待确认'
    let stateClass = 'j-chip-green'
    if (activeCorrection) {
      stateLabel = activeCorrection.statusLabel
      stateClass = 'j-chip-yellow'
    } else if (locked) {
      stateLabel = '已锁定'
      stateClass = 'j-chip-green'
    } else if (confirmed) {
      stateLabel = '已确认'
      stateClass = 'j-chip-blue'
    } else if (!canReview) {
      stateLabel = '只读'
      stateClass = ''
    } else if (blockers.length) {
      stateLabel = '待处理 ' + blockers.length
      stateClass = 'j-chip-yellow'
    }

    const canConfirm =
      canReview &&
      !locked &&
      !confirmed &&
      !!detail.preview &&
      nonTieBlockers.length === 0

    this.setData({
      loading: false,
      titleText: (snapshot.eventName || '赛事项目') + ' · ' + (snapshot.phaseName || '阶段'),
      stateLabel: stateLabel,
      stateClass: stateClass,
      ruleText: util.ruleSummary(rule),
      modeLabel: util.modeLabel(rule.mode),
      progress: detail.progress || { submitted: 0, total: 0, absent: 0 },
      participants: participants,
      tasks: tasks,
      blockers: blockers,
      previewRows: previewRows,
      outcomeText: outcomeText,
      canReview: canReview,
      latestStatus: latestStatus,
      needTieDecision: needTieDecision,
      tieOptions: tieOptions,
      canConfirm: canConfirm,
      corrections: corrections,
      replacementJudges: replacementJudges,
      supportsRanking: ['selection', 'soloStandings'].indexOf(snapshot.phaseType) >= 0,
      groupId: publication.groupId || '',
      battleLabel: '第 ' + (Number(snapshot.battleIndex) + 1) + ' 场 · 计分轮 ' + ((snapshot.roundIndex || 0) + 1)
    })
  },

  onBack() {
    util.backOr('/packages/judge/pages/review/review')
  },

  onRetry() {
    this.load()
  },

  onTieChoice(event) {
    this.setData({ tieChoice: event.currentTarget.dataset.value || '' })
  },

  onTieReasonInput(event) {
    this.setData({ tieReason: event.detail.value })
  },

  async onReturnTask(event) {
    if (this.data.acting) return
    const taskId = event.currentTarget.dataset.id
    const reason = await util.promptReason('退回裁判评分卡', '请填写退回原因')
    if (reason === null) return
    if (!reason) {
      ui.toast('必须填写退回原因')
      return
    }
    this.setData({ acting: true })
    try {
      await judgeApi.returnTask(taskId, reason)
      ui.toast('已退回', 'success')
      await this.load()
    } catch (err) {
      util.showError(err)
    } finally {
      this.setData({ acting: false })
    }
  },

  async onAbsenceTask(event) {
    if (this.data.acting) return
    const taskId = event.currentTarget.dataset.id
    const isAbsent = event.currentTarget.dataset.absent === 'true' || event.currentTarget.dataset.absent === true
    if (isAbsent) {
      const ok = await ui.confirm('确定恢复该裁判为正常执裁状态吗？', '恢复裁判')
      if (!ok) return
      this.setData({ acting: true })
      try {
        await judgeApi.setAbsence(taskId, false, '')
        ui.toast('已恢复', 'success')
        await this.load()
      } catch (err) {
        util.showError(err)
      } finally {
        this.setData({ acting: false })
      }
      return
    }
    const reason = await util.promptReason('登记裁判缺席', '请填写缺席原因（必填）')
    if (reason === null) return
    if (!reason) {
      ui.toast('必须填写缺席原因')
      return
    }
    this.setData({ acting: true })
    try {
      await judgeApi.setAbsence(taskId, true, reason)
      ui.toast('已登记缺席', 'success')
      await this.load()
    } catch (err) {
      util.showError(err)
    } finally {
      this.setData({ acting: false })
    }
  },

  onOpenCorrection(event) {
    if (this.data.acting) return
    const taskId = event.currentTarget.dataset.id
    const task = (this.data.tasks || []).find(function (item) {
      return item.id === taskId
    })
    if (!task || !task.canCorrect) return
    this.setData({
      correctionModal: {
        visible: true,
        taskId: task.id,
        targetJudgeName: task.judgeName,
        replacementOfficialId: '',
        reason: ''
      }
    })
  },

  onCloseCorrection() {
    if (this.data.acting) return
    this.setData({ 'correctionModal.visible': false })
  },

  onPickReplacement(event) {
    const id = event.currentTarget.dataset.id || ''
    this.setData({ 'correctionModal.replacementOfficialId': id })
  },

  onCorrectionReasonInput(event) {
    this.setData({ 'correctionModal.reason': event.detail.value })
  },

  async onSubmitCorrection() {
    if (this.data.acting) return
    const modal = this.data.correctionModal
    if (!modal.taskId) return
    const reason = String(modal.reason || '').trim()
    if (!reason) {
      ui.toast('请填写更正原因')
      return
    }
    const ok = await ui.confirm(
      '发起更正需要另一名裁判长或主评审复核；批准后将撤回该评分卡并作废当前锁定结果，等待裁判重新提交。',
      '发起更正'
    )
    if (!ok) return
    this.setData({ acting: true })
    try {
      await judgeApi.requestCorrection(this.publicationId, {
        taskId: modal.taskId,
        reason: reason,
        replacementOfficialId: modal.replacementOfficialId || null
      })
      ui.toast('更正申请已提交', 'success')
      this.setData({ 'correctionModal.visible': false })
      await this.load()
    } catch (err) {
      util.showError(err)
    } finally {
      this.setData({ acting: false })
    }
  },

  async onApproveCorrection(event) {
    if (this.data.acting) return
    const caseId = event.currentTarget.dataset.id
    const note = await util.promptReason('批准更正案', '可选：填写复核说明')
    if (note === null) return
    const ok = await ui.confirm(
      '批准后将撤回原评分卡并作废当前锁定结果，等待裁判重新提交。确定批准吗？',
      '批准更正'
    )
    if (!ok) return
    this.setData({ acting: true })
    try {
      await judgeApi.reviewCorrection(caseId, true, note)
      ui.toast('更正案已批准', 'success')
      await this.load()
    } catch (err) {
      util.showError(err)
    } finally {
      this.setData({ acting: false })
    }
  },

  async onRejectCorrection(event) {
    if (this.data.acting) return
    const caseId = event.currentTarget.dataset.id
    const note = await util.promptReason('驳回更正案', '请填写驳回原因（必填）')
    if (note === null) return
    if (!note) {
      ui.toast('必须填写驳回原因')
      return
    }
    const ok = await ui.confirm('驳回后保持原评分结果与锁定状态不变。确定驳回吗？', '驳回更正')
    if (!ok) return
    this.setData({ acting: true })
    try {
      await judgeApi.reviewCorrection(caseId, false, note)
      ui.toast('更正案已驳回', 'success')
      await this.load()
    } catch (err) {
      util.showError(err)
    } finally {
      this.setData({ acting: false })
    }
  },

  async onConfirm() {
    if (this.data.acting) return
    if (!this.data.canConfirm) {
      ui.toast('仍有未处理的阻断项')
      return
    }
    let tieDecision
    if (this.data.needTieDecision) {
      if (!this.data.tieChoice) {
        ui.toast('请先选择并列裁决结果')
        return
      }
      if (!String(this.data.tieReason || '').trim()) {
        ui.toast('请填写并列裁决原因')
        return
      }
      tieDecision = {
        winnerBreakerId: this.data.tieChoice === 'draw' ? null : this.data.tieChoice,
        reason: String(this.data.tieReason).trim()
      }
    }
    const ok = await ui.confirm('确认本场结果？确认后仍可在锁定前退回评分卡。', '确认结果')
    if (!ok) return
    this.setData({ acting: true })
    try {
      await judgeApi.confirmBattle(this.publicationId, tieDecision)
      ui.toast('结果已确认', 'success')
      await this.load()
    } catch (err) {
      util.showError(err)
    } finally {
      this.setData({ acting: false })
    }
  },

  async onLock() {
    if (this.data.acting) return
    const ok = await ui.confirm('锁定后将公布结果并用于排名或晋级，不能直接修改。确定锁定吗？', '锁定结果')
    if (!ok) return
    this.setData({ acting: true })
    try {
      await judgeApi.lockBattle(this.publicationId)
      ui.toast('结果已锁定', 'success')
      await this.load()
    } catch (err) {
      util.showError(err)
    } finally {
      this.setData({ acting: false })
    }
  },

  async loadRanking() {
    if (!this.data.groupId) return
    this.setData({ 'ranking.loading': true, 'ranking.error': '' })
    try {
      const res = await judgeApi.previewRanking(this.data.groupId, [])
      const latest = res.latestSnapshot || null
      const latestStatus = (latest && latest.status) || ''
      const finalized = latestStatus === 'confirmed' || latestStatus === 'locked'
      const previewRows = res.rows || []
      const rows = finalized && Array.isArray(latest.rows) ? latest.rows : previewRows
      const allBlockers = res.blockers || []
      const blockers = finalized ? [] : allBlockers
      const tieGroups = finalized
        ? []
        : allBlockers
            .filter(function (b) {
              return b.code === 'TIE_UNRESOLVED'
            })
            .map(function (b, index) {
              const ids = Array.isArray(b.breakerIds) ? b.breakerIds : []
              const members = ids.map(function (id) {
                const row =
                  previewRows.find(function (item) {
                    return item.groupMemberId === id
                  }) || {}
                return {
                  breakerId: id,
                  name: row.name || id,
                  bibNo: row.bibNo || '',
                  score: row.score === undefined || row.score === null ? '' : row.score,
                  rank: row.rank || ''
                }
              })
              return {
                key: 'tie-' + index,
                rank: members.length ? members[0].rank : '',
                members: members,
                order: members.map(function (m) {
                  return m.breakerId
                })
              }
            })
      const blockingBlockers = blockers.filter(function (b) {
        return b.code !== 'TIE_UNRESOLVED'
      })
      this.setData({
        ranking: {
          loaded: true,
          loading: false,
          error: '',
          rows: rows,
          blockers: blockers,
          blockingBlockers: blockingBlockers,
          tieGroups: tieGroups,
          latestStatus: latestStatus,
          version: (latest && latest.version) || 0
        }
      })
    } catch (err) {
      this.setData({
        ranking: {
          loaded: true,
          loading: false,
          error: util.errorText(err),
          rows: [],
          blockers: [],
          blockingBlockers: [],
          tieGroups: [],
          latestStatus: '',
          version: 0
        }
      })
    }
  },

  onTieMove(event) {
    if (this.data.acting) return
    const groupIndex = Number(event.currentTarget.dataset.group)
    const itemIndex = Number(event.currentTarget.dataset.index)
    const dir = Number(event.currentTarget.dataset.dir)
    const ranking = this.data.ranking
    const groups = (ranking.tieGroups || []).map(function (group) {
      return {
        key: group.key,
        rank: group.rank,
        members: (group.members || []).slice(),
        order: (group.order || []).slice()
      }
    })
    const group = groups[groupIndex]
    if (!group) return
    const next = itemIndex + dir
    if (next < 0 || next >= group.members.length) return
    const temp = group.members[itemIndex]
    group.members[itemIndex] = group.members[next]
    group.members[next] = temp
    group.order = group.members.map(function (member) {
      return member.breakerId
    })
    this.setData({ ranking: Object.assign({}, ranking, { tieGroups: groups }) })
  },

  async onConfirmRanking() {
    if (this.data.acting) return
    const ranking = this.data.ranking
    const blocking = ranking.blockingBlockers || []
    if (blocking.length) {
      ui.toast(blocking[0].message || '排名仍有阻断项，不能确认')
      return
    }
    const tieDecisions = (ranking.tieGroups || []).map(function (group) {
      return { orderedBreakerIds: (group.order || []).slice() }
    })
    const ok = await ui.confirm(
      tieDecisions.length
        ? '确认按当前并列顺序确定阶段排名？确认后可再锁定。'
        : '确认该阶段排名？确认后可再锁定。',
      '确认排名'
    )
    if (!ok) return
    this.setData({ acting: true })
    try {
      await judgeApi.confirmRanking(this.data.groupId, tieDecisions)
      ui.toast('排名已确认', 'success')
      await this.loadRanking()
    } catch (err) {
      util.showError(err)
    } finally {
      this.setData({ acting: false })
    }
  },

  async onLockRanking() {
    if (this.data.acting) return
    const ok = await ui.confirm('锁定排名后将对外可见并写入小组名次，确定锁定吗？', '锁定排名')
    if (!ok) return
    this.setData({ acting: true })
    try {
      await judgeApi.lockRanking(this.data.groupId)
      ui.toast('排名已锁定', 'success')
      await this.loadRanking()
    } catch (err) {
      util.showError(err)
    } finally {
      this.setData({ acting: false })
    }
  },

  noop() {}
})
