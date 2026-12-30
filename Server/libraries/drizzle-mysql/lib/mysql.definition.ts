import { DrizzleMySqlConfig } from './interfaces/mysql.interface'
import { ConfigurableModuleBuilder } from '@nestjs/common'

export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE, ASYNC_OPTIONS_TYPE } =
  new ConfigurableModuleBuilder<DrizzleMySqlConfig>()
    .setClassMethodName('forRoot')
    .setExtras(
      {
        isGlobal: true,
        tag: 'default'
      },
      (definition, extras) => ({
        ...definition,
        tag: extras.tag,
        isGlobal: extras.isGlobal
      })
    )
    .build()
