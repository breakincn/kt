import {
  UploadFileMissingException,
  UploadFileTooLargeException,
  UploadFileTypeUnsupportedException
} from '../../../shared/exception/exceptions'
import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { CosStorageService } from '../../application/service/cos-storage.service'
import { Controller, Get, Post, Query, Request, StreamableFile, UploadedFile, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'
import { memoryStorage } from 'multer'

const MAX_IMAGE_SIZE = 1 * 1024 * 1024
// 云托管域名请求体上限 20MiB，multer 硬上限留出 multipart 头部余量；业务上限由下面的 MAX_IMAGE_SIZE 控制
const HARD_BODY_LIMIT = 19 * 1024 * 1024

const ALLOWED_IMAGE_TYPES = new Map<string, string>([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/webp', 'webp']
])

@Controller({ version: '1' })
export class UploadController {
  constructor(private readonly cosStorageService: CosStorageService) {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '上传图片（赛季 logo / 赛事宣传图）' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200 })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' }
      }
    }
  })
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.UPLOAD_IMAGE)
  @Post('/uploads/images')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: HARD_BODY_LIMIT, files: 1 }
    })
  )
  public async uploadImage(@UploadedFile() file: Express.Multer.File, @Request() req: ExpressRequest) {
    if (!file) throw new UploadFileMissingException()

    const extension = ALLOWED_IMAGE_TYPES.get(file.mimetype)
    if (!extension) throw new UploadFileTypeUnsupportedException()
    if (file.size > MAX_IMAGE_SIZE) throw new UploadFileTooLargeException()

    const tenantId = req.session.tenantId || 'unknown'
    const uploaded = await this.cosStorageService.uploadImage({
      buffer: file.buffer,
      mimeType: file.mimetype,
      extension,
      folder: tenantId
    })

    return { url: uploaded.url, key: uploaded.key }
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '代理读取对象存储图片（供 Web 后台跨域裁剪）' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200 })
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.UPLOAD_IMAGE)
  @Get('/uploads/images/proxy')
  public async proxyImage(@Query('url') url: string): Promise<StreamableFile> {
    const { buffer, mimeType } = await this.cosStorageService.readPublicImage(url)
    return new StreamableFile(buffer, { type: mimeType })
  }
}
