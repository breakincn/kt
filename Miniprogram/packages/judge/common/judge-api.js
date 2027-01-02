const http = require('../../../utils/request')

function getMyTasks() {
  return http.get('/v1/officiating/tasks')
}

function getTask(taskId) {
  return http.get('/v1/officiating/tasks/' + taskId)
}

function submitCard(taskId, payload) {
  return http.post('/v1/officiating/tasks/' + taskId + '/submissions', payload)
}

function getReviewQueue(matchId) {
  return http.get('/v1/officiating/review/queue', matchId ? { matchId: matchId } : {})
}

function getReviewDetail(publicationId) {
  return http.get('/v1/officiating/review/publications/' + publicationId)
}

function returnTask(taskId, reason) {
  return http.post('/v1/officiating/review/tasks/' + taskId + '/return', { reason: reason })
}

function setAbsence(taskId, absent, reason) {
  return http.post('/v1/officiating/review/tasks/' + taskId + '/absence', {
    absent: absent,
    reason: reason || ''
  })
}

function confirmBattle(publicationId, tieDecision) {
  return http.post('/v1/officiating/review/publications/' + publicationId + '/confirm', {
    tieDecision: tieDecision || undefined
  })
}

function lockBattle(publicationId) {
  return http.post('/v1/officiating/review/publications/' + publicationId + '/lock', {})
}

function requestCorrection(publicationId, payload) {
  return http.post('/v1/officiating/review/publications/' + publicationId + '/corrections', payload)
}

function reviewCorrection(caseId, approve, note) {
  return http.post('/v1/officiating/review/corrections/' + caseId + '/review', {
    approve: approve,
    note: note || ''
  })
}

function getAdvancementSetup(matchId) {
  return http.get('/v1/officiating/admin/advancement', { matchId: matchId })
}

function saveAdvancementMapping(payload) {
  return http.post('/v1/officiating/admin/advancement/mappings', payload)
}

function deleteAdvancementMapping(mappingId) {
  return http.post('/v1/officiating/admin/advancement/mappings/' + mappingId + '/delete', {})
}

function applyAdvancementMapping(mappingId) {
  return http.post('/v1/officiating/admin/advancement/mappings/' + mappingId + '/apply', {})
}

function previewRanking(groupId, tieDecisions) {
  return http.post('/v1/officiating/review/ranking-scopes/' + groupId + '/preview', {
    tieDecisions: tieDecisions || []
  })
}

function confirmRanking(groupId, tieDecisions) {
  return http.post('/v1/officiating/review/ranking-scopes/' + groupId + '/confirm', {
    tieDecisions: tieDecisions || []
  })
}

function lockRanking(groupId) {
  return http.post('/v1/officiating/review/ranking-scopes/' + groupId + '/lock', {})
}

function getRankings(matchId) {
  return http.get('/v1/officiating/rankings', { matchId: matchId })
}

function getAdminSetup(matchId) {
  return http.get('/v1/officiating/admin/matches/' + matchId + '/setup')
}

function getPhaseBattles(phaseId) {
  return http.get('/v1/officiating/admin/phases/' + phaseId + '/battles')
}

function preflightBattle(battleId, options) {
  const params = {}
  if (options && options.ruleConfigId) params.ruleConfigId = options.ruleConfigId
  if (options && options.redBreakerId) params.redBreakerId = options.redBreakerId
  return http.get('/v1/officiating/admin/battles/' + battleId + '/preflight', params)
}

function saveDraftPublication(payload) {
  return http.post('/v1/officiating/admin/publications', payload)
}

function publishPublication(publicationId) {
  return http.post('/v1/officiating/admin/publications/' + publicationId + '/publish', {})
}

function cancelPublication(publicationId) {
  return http.post('/v1/officiating/admin/publications/' + publicationId + '/cancel', {})
}

function listRules(eventId) {
  return http.get('/v1/officiating/admin/rules', { eventId: eventId })
}

module.exports = {
  getMyTasks,
  getTask,
  submitCard,
  getReviewQueue,
  getReviewDetail,
  returnTask,
  setAbsence,
  confirmBattle,
  lockBattle,
  requestCorrection,
  reviewCorrection,
  getAdvancementSetup,
  saveAdvancementMapping,
  deleteAdvancementMapping,
  applyAdvancementMapping,
  previewRanking,
  confirmRanking,
  lockRanking,
  getRankings,
  getAdminSetup,
  getPhaseBattles,
  preflightBattle,
  saveDraftPublication,
  publishPublication,
  cancelPublication,
  listRules
}
