import {
  UploadFileMissingException,
  UploadFileTooLargeException,
  UploadFileTypeUnsupportedException
} from '../../../shared/exception/exceptions'
import { CosStorageService } from '../../application/service/cos-storage.service'
import { UploadController } from './upload.controller'
import { Test } from '@nestjs/testing'
import { Request as ExpressRequest } from 'express'

const buildFile = (overrides: Partial<Express.Multer.File>): Express.Multer.File =>
  ({
    buffer: Buffer.from('fake-image'),
    mimetype: 'image/png',
    size: 1024,
    originalname: 'logo.png',
    ...overrides
  }) as Express.Multer.File

describe('UploadController', () => {
  let controller: UploadController
  const uploadImage = jest.fn()
  const readPublicImage = jest.fn()
  const req = { session: { tenantId: 'T1' } } as unknown as ExpressRequest

  beforeEach(async () => {
    uploadImage.mockReset()
    readPublicImage.mockReset()
    const moduleRef = await Test.createTestingModule({
      controllers: [UploadController],
      providers: [{ provide: CosStorageService, useValue: { uploadImage, readPublicImage } }]
    }).compile()
    controller = moduleRef.get(UploadController)
  })

  it('缺少文件时抛「请选择要上传的图片」', async () => {
    await expect(controller.uploadImage(undefined as unknown as Express.Multer.File, req)).rejects.toBeInstanceOf(
      UploadFileMissingException
    )
    expect(uploadImage).not.toHaveBeenCalled()
  })

  it('非 png/jpg/webp 时抛类型不支持', async () => {
    const file = buildFile({ mimetype: 'application/pdf' })
    await expect(controller.uploadImage(file, req)).rejects.toBeInstanceOf(UploadFileTypeUnsupportedException)
    expect(uploadImage).not.toHaveBeenCalled()
  })

  it('超过 1MB 时抛文件过大', async () => {
    const file = buildFile({ size: 1 * 1024 * 1024 + 1 })
    await expect(controller.uploadImage(file, req)).rejects.toBeInstanceOf(UploadFileTooLargeException)
    expect(uploadImage).not.toHaveBeenCalled()
  })

  it('恰好 1MB 时允许上传（边界不含）', async () => {
    uploadImage.mockResolvedValue({ key: 'k', url: 'https://bucket.tcb.qcloud.la/k' })
    const file = buildFile({ size: 1 * 1024 * 1024 })

    await controller.uploadImage(file, req)

    expect(uploadImage).toHaveBeenCalled()
  })

  it('合法图片转存后返回链接，目录按租户隔离', async () => {
    uploadImage.mockResolvedValue({ key: 'web-admin/T1/202612/x.png', url: 'https://bucket.tcb.qcloud.la/web-admin/T1/202612/x.png' })
    const file = buildFile({ mimetype: 'image/jpeg' })

    const result = await controller.uploadImage(file, req)

    expect(uploadImage).toHaveBeenCalledWith({
      buffer: file.buffer,
      mimeType: 'image/jpeg',
      extension: 'jpg',
      folder: 'T1'
    })
    expect(result).toEqual({
      url: 'https://bucket.tcb.qcloud.la/web-admin/T1/202612/x.png',
      key: 'web-admin/T1/202612/x.png'
    })
  })

  it('租户缺失时回落到 unknown 目录，不影响上传', async () => {
    uploadImage.mockResolvedValue({ key: 'k', url: 'https://bucket.tcb.qcloud.la/k' })
    const anonymous = { session: { tenantId: null } } as unknown as ExpressRequest

    await controller.uploadImage(buildFile({}), anonymous)

    expect(uploadImage).toHaveBeenCalledWith(expect.objectContaining({ folder: 'unknown' }))
  })

  it('代理读取按原样透传地址，并返回带图片类型的流', async () => {
    readPublicImage.mockResolvedValue({ buffer: Buffer.from('img'), mimeType: 'image/png' })
    const url = 'https://bucket.tcb.qcloud.la/web-admin/T1/202612/x.png'

    const file = await controller.proxyImage(url)

    expect(readPublicImage).toHaveBeenCalledWith(url)
    expect(file.getHeaders().type).toBe('image/png')
  })
})
