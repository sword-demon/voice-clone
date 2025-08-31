import { NextRequest, NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import path from 'path'
import { logger } from '@/lib/logger'
import { withErrorHandler } from '@/lib/error-handler'

async function createBackupHandler(request: NextRequest) {
  try {
    await logger.info('开始创建数据库备份')

    const backupDir = path.join(process.cwd(), 'backups')
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const backupFileName = `database-backup-${timestamp}.db`
    const backupPath = path.join(backupDir, backupFileName)

    // 确保备份目录存在
    try {
      await fs.access(backupDir)
    } catch {
      await fs.mkdir(backupDir, { recursive: true })
      await logger.info('创建备份目录:', backupDir)
    }

    // SQLite数据库文件路径
    const dbPath = path.join(process.cwd(), 'prisma', 'dev.db')

    try {
      // 检查数据库文件是否存在
      await fs.access(dbPath)
      
      // 复制数据库文件作为备份
      await fs.copyFile(dbPath, backupPath)
      
      const stats = await fs.stat(backupPath)
      
      await logger.info('数据库备份创建成功', {
        backupFile: backupFileName,
        size: stats.size,
        path: backupPath
      })

      return NextResponse.json({
        success: true,
        message: '数据库备份创建成功',
        data: {
          fileName: backupFileName,
          size: stats.size,
          path: backupPath,
          timestamp: new Date().toISOString()
        }
      })

    } catch (error: any) {
      await logger.error('创建数据库备份失败', error)
      
      if (error.code === 'ENOENT') {
        throw new Error('数据库文件不存在，请先初始化数据库')
      }
      
      throw new Error(`创建备份失败: ${error.message}`)
    }

  } catch (error: any) {
    await logger.error('备份操作失败', error)
    throw error
  }
}

async function getBackupsHandler(request: NextRequest) {
  try {
    const backupDir = path.join(process.cwd(), 'backups')
    
    try {
      const files = await fs.readdir(backupDir)
      const backupFiles = files.filter(file => file.endsWith('.db'))
      
      const backups = await Promise.all(
        backupFiles.map(async (file) => {
          const filePath = path.join(backupDir, file)
          const stats = await fs.stat(filePath)
          
          return {
            fileName: file,
            size: stats.size,
            createdAt: stats.birthtime,
            modifiedAt: stats.mtime
          }
        })
      )
      
      // 按创建时间倒序排序
      backups.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      
      await logger.info('获取备份列表成功', { count: backups.length })

      return NextResponse.json({
        success: true,
        data: {
          backups,
          total: backups.length
        }
      })

    } catch (error: any) {
      if (error.code === 'ENOENT') {
        return NextResponse.json({
          success: true,
          data: {
            backups: [],
            total: 0
          },
          message: '备份目录不存在'
        })
      }
      
      throw error
    }

  } catch (error: any) {
    await logger.error('获取备份列表失败', error)
    throw error
  }
}

async function restoreBackupHandler(request: NextRequest) {
  try {
    const body = await request.json()
    const { fileName, confirm } = body

    if (!fileName) {
      return NextResponse.json({
        success: false,
        error: '请指定备份文件名'
      }, { status: 400 })
    }

    if (!confirm) {
      return NextResponse.json({
        success: false,
        error: '请确认恢复操作，这将覆盖当前数据库'
      }, { status: 400 })
    }

    await logger.warn('开始恢复数据库', { fileName })

    const backupDir = path.join(process.cwd(), 'backups')
    const backupPath = path.join(backupDir, fileName)
    const dbPath = path.join(process.cwd(), 'prisma', 'dev.db')

    // 检查备份文件是否存在
    try {
      await fs.access(backupPath)
    } catch {
      throw new Error('指定的备份文件不存在')
    }

    // 创建当前数据库的临时备份
    const tempBackupPath = path.join(backupDir, `temp-before-restore-${Date.now()}.db`)
    try {
      await fs.copyFile(dbPath, tempBackupPath)
      await logger.info('创建临时备份', { tempBackupPath })
    } catch (error) {
      await logger.warn('创建临时备份失败', error)
      // 不阻止恢复操作
    }

    try {
      // 恢复备份文件
      await fs.copyFile(backupPath, dbPath)
      
      await logger.info('数据库恢复成功', { fileName })

      return NextResponse.json({
        success: true,
        message: '数据库恢复成功',
        data: {
          restoredFrom: fileName,
          timestamp: new Date().toISOString(),
          tempBackup: path.basename(tempBackupPath)
        }
      })

    } catch (error: any) {
      await logger.error('数据库恢复失败', error)
      
      // 尝试恢复临时备份
      try {
        await fs.copyFile(tempBackupPath, dbPath)
        await logger.info('已回滚到恢复前状态')
      } catch (rollbackError) {
        await logger.error('回滚失败', rollbackError)
      }
      
      throw new Error(`数据库恢复失败: ${error.message}`)
    }

  } catch (error: any) {
    await logger.error('恢复操作失败', error)
    throw error
  }
}

async function deleteBackupHandler(request: NextRequest) {
  try {
    const body = await request.json()
    const { fileName, confirm } = body

    if (!fileName) {
      return NextResponse.json({
        success: false,
        error: '请指定备份文件名'
      }, { status: 400 })
    }

    if (!confirm) {
      return NextResponse.json({
        success: false,
        error: '请确认删除操作'
      }, { status: 400 })
    }

    const backupDir = path.join(process.cwd(), 'backups')
    const backupPath = path.join(backupDir, fileName)

    try {
      await fs.access(backupPath)
      await fs.unlink(backupPath)
      
      await logger.info('删除备份文件成功', { fileName })

      return NextResponse.json({
        success: true,
        message: '备份文件删除成功'
      })

    } catch (error: any) {
      if (error.code === 'ENOENT') {
        throw new Error('指定的备份文件不存在')
      }
      
      throw new Error(`删除备份文件失败: ${error.message}`)
    }

  } catch (error: any) {
    await logger.error('删除备份失败', error)
    throw error
  }
}

export const POST = withErrorHandler(createBackupHandler)
export const GET = withErrorHandler(getBackupsHandler)
export const PUT = withErrorHandler(restoreBackupHandler)
export const DELETE = withErrorHandler(deleteBackupHandler)