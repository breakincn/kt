import { IsPublicApi } from '../../../user/infrastructure/decorators/is-public-api.decorator'
import { FileUploadDto } from '../dto/file-upload.dto'
import { InjectQueue } from '@nestjs/bullmq'
import { Controller, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiBody, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Queue } from 'bullmq'
import { diskStorage } from 'multer'
import { extname } from 'path'

@Controller({ version: '1' })
export class ImporterController {
  constructor(@InjectQueue('import_excel_queue') private importExcelQueue: Queue) {}

  @ApiTags('test')
  @ApiOperation({ summary: '导入选手' })
  @ApiResponse({ status: 200 })
  // @ApiBearerAuth()
  // @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @IsPublicApi()
  @Post('events/:eventId/athletes-import')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: 'uploads',
        filename: (_req, file, cb) => {
          return cb(null, `${Date.now()}${extname(file.originalname)}`)
        }
      })
    })
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'List of cats',
    type: FileUploadDto
  })
  @Post('/import/athletes')
  public async uploadForAthletes(@Param('eventId') eventId: string, @UploadedFile() file: Express.Multer.File) {
    this.importExcelQueue.add('import_athletes', { eventId: eventId, file })
  }
}
