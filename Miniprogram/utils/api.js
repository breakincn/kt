const http = require('./request')

const ROLE_NOT_MATCH = '000_001_001_002'
const NO_WECHAT_USER = '000_001_002_001'
const USER_NOT_FOUND = '000_001_004_002'

/* ------------------------------ 登录与账号 ------------------------------ */

function login(account, password) {
  return http.post('/sign-in', { account: account, password: password }, { auth: false, retry: false })
}

function wechatQuickLogin(code) {
  return http.post('/wechat-quickly-sign-in', { code: code }, { auth: false, retry: false })
}

function wechatBind(code, account, password) {
  return http.post('/wechat-sign-in', { code: code, account: account, password: password }, { auth: false, retry: false })
}

function wechatSignUp(code, username, password) {
  return http.post('/wechat-sign-up', { code: code, username: username, password: password }, { auth: false, retry: false })
}

function signOut() {
  return http.del('/sign-out', {}, { retry: false })
}

function codeLogin(code) {
  return http.post('/code-sign-in', { code: code }, { auth: false, retry: false })
}

function getAccount() {
  return http.get('/account')
}

/* ------------------------------ 运动员资料 ------------------------------ */

function getAthlete() {
  return http.get('/v1/athlete')
}

function updateAthlete(payload) {
  return http.patch('/v1/athlete', payload)
}

/* ------------------------------ 赛季 / 赛事 / 项目 ------------------------------ */

function getSeasons(params) {
  return http.get('/v1/seasons', params || { perPage: 50, currentPage: 1 }, { auth: false })
}

function getSeason(id) {
  return http.get('/v1/seasons/' + id, {}, { auth: false })
}

function getSeasonIntroduction(id) {
  return http.get('/v1/seasons/' + id + '/introduction', {}, { auth: false })
}

function getMatches(params) {
  return http.get('/v1/matches', params || { perPage: 20, currentPage: 1 }, { auth: false })
}

function getMatch(id) {
  return http.get('/v1/matches/' + id, {}, { auth: false })
}

function getMatchIntroduction(id) {
  return http.get('/v1/matches/' + id + '/introduction', {}, { auth: false })
}

function getEvents(matchId) {
  return http.get('/v1/matches/' + matchId + '/events', {}, { auth: false })
}

function getEvent(eventId) {
  return http.get('/v1/events/' + eventId, {}, { auth: false })
}

/* ------------------------------ 报名活动 ------------------------------ */

// 公开接口：某场赛事下的全部报名活动
function getMatchActivities(matchId) {
  return http.get('/v1/match/' + matchId + '/activities', {}, { auth: false })
}

function getActivity(activityId) {
  return http.get('/v1/activities/' + activityId, {}, { auth: false })
}

/* ------------------------------ 报名与检录 ------------------------------ */

// 选手：我提交的报名
function getMyApplications() {
  return http.get('/v1/applications/submit_by_me')
}

// 选手：提交报名
function submitApplication(activityId, payload) {
  return http.post('/v1/activities/' + activityId + '/applications', payload)
}

// 租户管理员：某活动全部报名
function getActivityApplications(activityId) {
  return http.get('/v1/activities/' + activityId + '/applications')
}

function approveApplication(applicationId) {
  return http.post('/v1/applications/' + applicationId + '/approve', {})
}

function rejectApplication(applicationId) {
  return http.post('/v1/applications/' + applicationId + '/reject', {})
}

function checkInApplication(applicationId) {
  return http.post('/v1/applications/' + applicationId + '/check-in', {})
}

/* ------------------------------ 队伍（团体项目） ------------------------------ */

function getOwnedTeams() {
  return http.get('/v1/teams/owned')
}

function getJoinedTeams() {
  return http.get('/v1/teams/joined')
}

/* ------------------------------ 租户管理员：赛事管理 ------------------------------ */

function createSeason(payload) {
  return http.post('/v1/seasons', payload)
}

function createEvent(matchId, payload) {
  return http.post('/v1/matches/' + matchId + '/events', payload)
}

function getEventFormat(eventId) {
  return http.get('/v1/events/' + eventId + '/formats')
}

function saveEventFormat(eventId, plans) {
  return http.post('/v1/events/' + eventId + '/formats', { plans: plans })
}

function getGradeSchemas() {
  return http.get('/v1/grade-schemas')
}

function getAvailableSections(matchId) {
  return http.get('/v1/matches/' + matchId + '/available-sections')
}

function getMatchSchedule(matchId) {
  return http.get('/v1/matches/' + matchId + '/schedules')
}

function saveMatchSchedule(matchId, plans) {
  return http.post('/v1/matches/' + matchId + '/schedules', { plans: plans })
}

function generateUnitBattles(matchId, unitId) {
  return http.post('/v1/matches/' + matchId + '/schedules/units/' + unitId + '/generate', {})
}

function getMatchOfficials(matchId) {
  return http.get('/v1/matches/' + matchId + '/officials')
}

function createOfficial(matchId, payload) {
  return http.post('/v1/matches/' + matchId + '/officials', payload)
}

function deleteOfficial(officialId) {
  return http.del('/v1/officials/' + officialId, {})
}

function getOfficiatingAdminSetup(matchId) {
  return http.get('/v1/officiating/admin/matches/' + matchId + '/setup')
}

function createActivity(payload) {
  return http.post('/v1/activities', payload)
}

function updateActivity(activityId, payload) {
  return http.patch('/v1/activities/' + activityId, payload)
}

module.exports = {
  ROLE_NOT_MATCH,
  NO_WECHAT_USER,
  USER_NOT_FOUND,
  login,
  wechatQuickLogin,
  wechatBind,
  wechatSignUp,
  signOut,
  codeLogin,
  getAccount,
  getAthlete,
  updateAthlete,
  getSeasons,
  getSeason,
  getSeasonIntroduction,
  getMatches,
  getMatch,
  getMatchIntroduction,
  getEvents,
  getEvent,
  getMatchActivities,
  getActivity,
  getMyApplications,
  submitApplication,
  getActivityApplications,
  approveApplication,
  rejectApplication,
  checkInApplication,
  getOwnedTeams,
  getJoinedTeams,
  createSeason,
  createEvent,
  getEventFormat,
  saveEventFormat,
  getGradeSchemas,
  getAvailableSections,
  getMatchSchedule,
  saveMatchSchedule,
  generateUnitBattles,
  getMatchOfficials,
  createOfficial,
  deleteOfficial,
  getOfficiatingAdminSetup,
  createActivity,
  updateActivity
}
