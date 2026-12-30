import { ConfigModuleOptions } from './interfaces/config-module-options.interface'
import { createConfigFactoryFrom } from './utils/create-config-factory.util'
import { DynamicModule, Module } from '@nestjs/common'
import { ConfigModule as NestConfigModule } from '@nestjs/config'

@Module({})
export class ConfigModule {
  static forRoot(options: ConfigModuleOptions): DynamicModule {
    const configFactory = createConfigFactoryFrom(options.configPath)
    return NestConfigModule.forRoot({
      cache: true,
      isGlobal: true,
      ignoreEnvFile: true,
      ignoreEnvVars: true,
      load: [configFactory]
    })
  }
}
