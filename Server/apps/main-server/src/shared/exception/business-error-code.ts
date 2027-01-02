export const BusinessErrorcode = {
  // 用户不存在或者用户名密码校验错误
  USER_OR_PASSWORD_VERIFICATION_ERROR: '000_001_001_001',
  // 角色不匹配
  ROLE_NOT_MATCH: '000_001_001_002',
  // 访问令牌不存在于request header中
  ACCESS_TOKEN_NOT_FOUND_IN_REQUEST_HEADER: '000_001_001_003',
  // 访问令牌不存在于缓存中
  ACCESS_TOKEN_NOT_FOUND_IN_CACHE: '000_001_001_004',
  // 访问令牌解析失败
  ACCESS_TOKEN_PARSE_FAILED: '000_001_001_005',
  // 没有权限访问资源
  NO_PERMISSION_TO_ACCESS_RESOURCE: '000_001_001_006',

  // 微信用户不存在
  NO_WECHAT_USER_FOUND: '000_001_002_001',
  // 微信用户已存在
  WECHAT_USER_DUP: '000_001_002_002',
  //  openId不匹配
  OPENID_NOT_MATCH: '000_001_002_003',

  // refresh token存在于cache中，但是new access token不存在于缓存中
  OLD_EXISTS_IN_CACHE_BUT_NEW_DOES_NOT: '000_001_003_001',
  // refresh token对应的user不存在
  USER_WITH_OLD_TOKEN_NOT_FOUND: '000_001_003_002',
  // refresh token校验失败, refresh token与user的refresh token不匹配
  REFRESH_TOKEN_VERIFICATION_ERROR: '000_001_003_003',

  // business logic error
  BUSINESS_LOGIC_ERROR: '000_001_004_000',
  // 用户已存在
  USER_DUPLICATE: '000_001_004_001',
  // 用户不存在
  USER_NOT_FOUND: '000_001_004_002',

  // 租户已存在
  TENANT_DUPLICATE: '000_001_005_001',
  // 租户不存在
  TENANT_NOT_FOUND: '000_001_005_002',

  // 赛季名重复
  SEASON_NAME_DUPLICATE: '000_001_006_001',
  // 日期范围无效
  DATE_SPAN_INVALID: '000_001_006_002',
  // 赛季不存在
  SEASON_NOT_FOUND: '000_001_006_003',
  // 赛事不存在
  MATCH_NOT_FOUND: '000_001_006_004',
  // 赛事的日期超出了赛季的日期
  MATCH_DATE_OUT_OF_SEASON_DATE: '000_001_006_005',
  // 赛季的日期范围需大于其内赛事的最大起止日期范围
  SEASON_DATE_MUST_INCLUSIVE_OF_MAX_DATE: '000_001_006_006',
  // 精彩时刻不存在
  MOMENT_NOT_FOUND: '000_001_006_007',
  // 项目不存在
  EVENT_NOT_FOUND: '000_001_006_008',
  // 官员不存在
  OFFICIAL_NOT_FOUND: '000_001_006_009',
  // 队伍不存在
  TEAM_NOT_FOUND: '000_001_006_010',
  // application不存在
  APPLICATION_NOT_FOUND: '000_001_006_012',
  // athlete不存在
  ATHLETE_NOT_FOUND: '000_001_006_013',
  // teamMember不存在
  TEAM_MEMBER_NOT_FOUND: '000_001_006_014',
  // athlete已存在
  ATHLETE_ALREADY_EXISTS: '000_001_006_015',
  // activity不存在
  ACTIVITY_NOT_FOUND: '000_001_006_016',
  // template不存在
  TEMPLATE_NOT_FOUND: '000_001_006_017',
  // specification已存在
  ACTIVITY_ALREADY_EXISTS: '000_001_006_018',

  // 上传文件缺失
  UPLOAD_FILE_MISSING: '000_001_007_001',
  // 上传文件类型不支持
  UPLOAD_FILE_TYPE_UNSUPPORTED: '000_001_007_002',
  // 上传文件超过大小限制
  UPLOAD_FILE_TOO_LARGE: '000_001_007_003',
  // 对象存储上传失败
  UPLOAD_STORAGE_FAILED: '000_001_007_004',
  // 代理读取的图片地址不在允许范围
  UPLOAD_IMAGE_SOURCE_NOT_ALLOWED: '000_001_007_005',
  // 代理读取图片失败
  UPLOAD_IMAGE_READ_FAILED: '000_001_007_006'
}
