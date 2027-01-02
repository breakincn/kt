import { BusinessErrorcode } from './business-error-code'
import { BusinessException } from './business.exception'
import { HttpStatus } from '@nestjs/common'

export class NoPermissionToAccessResourceException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.NO_PERMISSION_TO_ACCESS_RESOURCE,
      messageKey: 'error.NO_PERMISSION_TO_ACCESS_RESOURCE',
      statusCode: HttpStatus.FORBIDDEN
    })
  }
}

export class SeasonNoFoundException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.SEASON_NOT_FOUND,
      messageKey: 'error.SEASON_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND
    })
  }
}

export class MatchNoFoundException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.MATCH_NOT_FOUND,
      messageKey: 'error.MATCH_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND
    })
  }
}

export class EventNoFoundException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.EVENT_NOT_FOUND,
      messageKey: 'error.EVENT_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND
    })
  }
}

export class MomentNoFoundException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.MOMENT_NOT_FOUND,
      messageKey: 'error.MOMENT_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND
    })
  }
}

export class OfficialNoFoundException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.OFFICIAL_NOT_FOUND,
      messageKey: 'error.OFFICIAL_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND
    })
  }
}

export class TeamNoFoundException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.TEAM_NOT_FOUND,
      messageKey: 'error.TEAM_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND
    })
  }
}

export class TeamMemberNoFoundException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.TEAM_MEMBER_NOT_FOUND,
      messageKey: 'error.TEAM_MEMBER_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND
    })
  }
}

export class AthleteNoFoundException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.ATHLETE_NOT_FOUND,
      messageKey: 'error.ATHLETE_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND
    })
  }
}

export class AthleteAlreadyExistsException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.ATHLETE_ALREADY_EXISTS,
      messageKey: 'error.ATHLETE_ALREADY_EXISTS',
      statusCode: HttpStatus.CONFLICT
    })
  }
}

export class ActivityNoFoundException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.ACTIVITY_NOT_FOUND,
      messageKey: 'error.ACTIVITY_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND
    })
  }
}

export class ActivityAlreadyExistsException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.ACTIVITY_ALREADY_EXISTS,
      messageKey: 'error.ACTIVITY_ALREADY_EXISTS',
      statusCode: HttpStatus.CONFLICT
    })
  }
}

export class ApplicationNoFoundException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.APPLICATION_NOT_FOUND,
      messageKey: 'error.APPLICATION_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND
    })
  }
}

export class TemplateNoFoundException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.TEMPLATE_NOT_FOUND,
      messageKey: 'error.TEMPLATE_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND
    })
  }
}

export class UploadFileMissingException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.UPLOAD_FILE_MISSING,
      messageKey: 'error.UPLOAD_FILE_MISSING',
      statusCode: HttpStatus.BAD_REQUEST
    })
  }
}

export class UploadFileTypeUnsupportedException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.UPLOAD_FILE_TYPE_UNSUPPORTED,
      messageKey: 'error.UPLOAD_FILE_TYPE_UNSUPPORTED',
      statusCode: HttpStatus.BAD_REQUEST
    })
  }
}

export class UploadFileTooLargeException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.UPLOAD_FILE_TOO_LARGE,
      messageKey: 'error.UPLOAD_FILE_TOO_LARGE',
      statusCode: HttpStatus.PAYLOAD_TOO_LARGE
    })
  }
}

export class UploadStorageFailedException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.UPLOAD_STORAGE_FAILED,
      messageKey: 'error.UPLOAD_STORAGE_FAILED',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR
    })
  }
}

export class UploadImageSourceNotAllowedException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.UPLOAD_IMAGE_SOURCE_NOT_ALLOWED,
      messageKey: 'error.UPLOAD_IMAGE_SOURCE_NOT_ALLOWED',
      statusCode: HttpStatus.BAD_REQUEST
    })
  }
}

export class UploadImageReadFailedException extends BusinessException {
  constructor() {
    super({
      code: BusinessErrorcode.UPLOAD_IMAGE_READ_FAILED,
      messageKey: 'error.UPLOAD_IMAGE_READ_FAILED',
      statusCode: HttpStatus.BAD_GATEWAY
    })
  }
}
