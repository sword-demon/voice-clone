import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { db } from '@/lib/db'
import { modelsTable, voiceFilesTable, ttsRequestsTable, settingsTable, fileUploadsTable } from '@/db/schema'
import { count, eq } from 'drizzle-orm'
import { exec } from 'child_process'
import { promisify } from 'util'
import { logger } from '@/lib/logger'
import { withErrorHandler } from '@/lib/error-handler'
import path from 'path'

const execAsync = promisify(exec)

async function initDatabaseHandler(request: NextRequest) {
  try {
    await logger.info('开始数据库初始化')

    // 1. 检查数据库连接
    await logger.info('检查数据库连接...')
    try {
      await prisma.$connect()
      await logger.info('数据库连接成功')
    } catch (error: any) {
      await logger.error('数据库连接失败', error)
      throw new Error(`数据库连接失败: ${error.message}`)
    }

    // 2. 运行数据库迁移
    await logger.info('运行数据库迁移...')
    try {
      const { stdout, stderr } = await execAsync('npx prisma migrate dev --name init', {
        cwd: process.cwd(),
        env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL }
      })
      
      if (stderr && !stderr.includes('warning')) {
        await logger.warn('迁移警告', { stderr })
      }
      
      await logger.info('数据库迁移完成', { stdout })
    } catch (error: any) {
      // 如果迁移失败，尝试强制重置
      await logger.warn('迁移失败，尝试强制重置', { error: error.message })
      
      try {
        const { stdout } = await execAsync('npx prisma migrate reset --force', {
          cwd: process.cwd(),
          env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL }
        })
        await logger.info('数据库重置完成', { stdout })
      } catch (resetError: any) {
        await logger.error('数据库重置失败', resetError)
        throw new Error(`数据库迁移和重置都失败: ${resetError.message}`)
      }
    }

    // 3. 生成Prisma客户端
    await logger.info('生成Prisma客户端...')
    try {
      const { stdout } = await execAsync('npx prisma generate', {
        cwd: process.cwd()
      })
      await logger.info('Prisma客户端生成完成', { stdout })
    } catch (error: any) {
      await logger.error('Prisma客户端生成失败', error)
      throw new Error(`Prisma客户端生成失败: ${error.message}`)
    }

    // 4. 验证数据库表结构
    await logger.info('验证数据库表结构...')
    try {
      // 检查主要表是否存在
      const tables = await prisma.$queryRaw`
        SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;
      ` as { name: string }[]
      
      const requiredTables = ['models', 'voice_files', 'tts_requests', 'settings', 'file_uploads']
      const existingTables = tables.map(t => t.name)
      
      const missingTables = requiredTables.filter(table => !existingTables.includes(table))
      
      if (missingTables.length > 0) {
        throw new Error(`缺少必需的数据表: ${missingTables.join(', ')}`)
      }
      
      await logger.info('数据表验证完成', { 
        tables: existingTables,
        totalTables: existingTables.length 
      })
    } catch (error: any) {
      await logger.error('数据表验证失败', error)
      throw new Error(`数据表验证失败: ${error.message}`)
    }

    // 5. 创建必要的目录结构
    await logger.info('创建文件存储目录...')
    try {
      const { promises: fs } = await import('fs')
      
      const directories = [
        'uploads',
        'uploads/voices',
        'uploads/covers', 
        'uploads/tts',
        'uploads/temp',
        'logs'
      ]
      
      for (const dir of directories) {
        const fullPath = path.join(process.cwd(), dir)
        try {
          await fs.access(fullPath)
          await logger.debug(`目录已存在: ${dir}`)
        } catch {
          await fs.mkdir(fullPath, { recursive: true })
          await logger.info(`创建目录: ${dir}`)
        }
      }
    } catch (error: any) {
      await logger.warn('创建目录失败', error)
      // 不抛出错误，因为目录创建失败不是致命的
    }

    // 6. 插入初始数据（如果需要）
    await logger.info('检查是否需要初始数据...')
    try {
      const settingsCountResult = await db.select({ count: count() }).from(settingsTable)
      const settingsCount = settingsCountResult[0]?.count || 0
      await logger.info(`当前设置记录数: ${settingsCount}`)
      
      // 这里可以添加其他初始数据的创建逻辑
      
    } catch (error: any) {
      await logger.warn('检查初始数据失败', error)
    }

    // 7. 测试基本操作
    await logger.info('测试数据库基本操作...')
    try {
      // 创建一个测试记录然后删除
      const testUploadResult = await db
        .insert(fileUploadsTable)
        .values({
          fileName: 'test_init.txt',
          originalName: 'test_init.txt',
          filePath: '/tmp/test_init.txt',
          size: 0,
          mimeType: 'text/plain',
          purpose: 'audio',
          status: 'uploaded'
        })
        .returning({ id: fileUploadsTable.id })
      
      const testUploadId = testUploadResult[0].id
      
      await db
        .delete(fileUploadsTable)
        .where(eq(fileUploadsTable.id, testUploadId))
      
      await logger.info('数据库基本操作测试通过')
    } catch (error: any) {
      await logger.error('数据库基本操作测试失败', error)
      throw new Error(`数据库基本操作测试失败: ${error.message}`)
    }

    await logger.info('数据库初始化完成')

    return NextResponse.json({
      success: true,
      message: '数据库初始化成功',
      data: {
        timestamp: new Date().toISOString(),
        database: 'SQLite',
        migrations: 'completed',
        directories: 'created'
      }
    })

  } catch (error: any) {
    await logger.error('数据库初始化失败', error)
    throw error
  } finally {
    try {
      await prisma.$disconnect()
    } catch (error) {
      await logger.warn('断开数据库连接失败', error)
    }
  }
}

// 获取数据库状态
async function getDatabaseStatusHandler(request: NextRequest) {
  try {
    await logger.info('检查数据库状态')

    // 检查连接
    let connected = false
    let connectionError = null
    
    try {
      await prisma.$connect()
      connected = true
    } catch (error: any) {
      connectionError = error.message
    }

    if (!connected) {
      return NextResponse.json({
        success: false,
        error: '数据库连接失败',
        data: {
          connected: false,
          error: connectionError
        }
      })
    }

    // 获取表信息
    const tables = await prisma.$queryRaw`
      SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;
    ` as { name: string }[]

    // 获取各表记录数
    const [
      modelsCountResult,
      voiceFilesCountResult,
      ttsRequestsCountResult,
      settingsCountResult,
      fileUploadsCountResult
    ] = await Promise.all([
      db.select({ count: count() }).from(modelsTable).catch(() => [{ count: 0 }]),
      db.select({ count: count() }).from(voiceFilesTable).catch(() => [{ count: 0 }]),
      db.select({ count: count() }).from(ttsRequestsTable).catch(() => [{ count: 0 }]),
      db.select({ count: count() }).from(settingsTable).catch(() => [{ count: 0 }]),
      db.select({ count: count() }).from(fileUploadsTable).catch(() => [{ count: 0 }])
    ])

    const modelsCount = modelsCountResult[0]?.count || 0
    const voiceFilesCount = voiceFilesCountResult[0]?.count || 0
    const ttsRequestsCount = ttsRequestsCountResult[0]?.count || 0
    const settingsCount = settingsCountResult[0]?.count || 0
    const fileUploadsCount = fileUploadsCountResult[0]?.count || 0

    return NextResponse.json({
      success: true,
      data: {
        connected: true,
        database: 'SQLite',
        tables: tables.map(t => t.name),
        counts: {
          models: modelsCount,
          voiceFiles: voiceFilesCount,
          ttsRequests: ttsRequestsCount,
          settings: settingsCount,
          fileUploads: fileUploadsCount
        },
        timestamp: new Date().toISOString()
      }
    })

  } catch (error: any) {
    await logger.error('获取数据库状态失败', error)
    throw error
  } finally {
    try {
      await prisma.$disconnect()
    } catch (error) {
      await logger.warn('断开数据库连接失败', error)
    }
  }
}

export const POST = withErrorHandler(initDatabaseHandler)
export const GET = withErrorHandler(getDatabaseStatusHandler)