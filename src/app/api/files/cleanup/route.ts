import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { fileUploadsTable, voiceFilesTable, ttsRequestsTable, modelsTable } from '@/db/schema'
import { eq, lt, and, isNotNull, count, desc, sum } from 'drizzle-orm'
import { sql } from 'drizzle-orm'
import { cleanupOldFiles, deleteFile } from '@/lib/file-utils'
import path from 'path'

// 文件清理API
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { maxAge = 24 * 60 * 60 * 1000, dryRun = false } = body // 默认24小时
    
    console.log('开始文件清理任务:', { maxAge, dryRun })
    
    const results = {
      orphanFiles: 0,        // 孤立文件
      expiredUploads: 0,     // 过期上传
      expiredTtsOutputs: 0,  // 过期TTS输出
      expiredTemp: 0,        // 过期临时文件
      errors: [] as string[]
    }
    
    try {
      // 1. 清理孤立的上传文件（数据库中没有记录的文件）
      const uploadDirectories = ['uploads/voices', 'uploads/covers', 'uploads/tts']
      
      for (const dir of uploadDirectories) {
        try {
          const fullPath = path.join(process.cwd(), dir)
          const { promises: fs } = await import('fs')
          
          try {
            const files = await fs.readdir(fullPath)
            
            for (const fileName of files) {
              const filePath = path.join(fullPath, fileName)
              
              // 检查数据库中是否有此文件的记录
              const [fileUploadExists, voiceFileExists, ttsRequestExists] = await Promise.all([
                db.select({ id: fileUploadsTable.id })
                  .from(fileUploadsTable)
                  .where(eq(fileUploadsTable.fileName, fileName))
                  .limit(1),
                db.select({ id: voiceFilesTable.id })
                  .from(voiceFilesTable)
                  .where(eq(voiceFilesTable.fileName, fileName))
                  .limit(1),
                db.select({ id: ttsRequestsTable.id })
                  .from(ttsRequestsTable)
                  .where(eq(ttsRequestsTable.outputPath, fileName))
                  .limit(1)
              ])
              
              const fileExists = fileUploadExists[0] || voiceFileExists[0] || ttsRequestExists[0]
              
              if (!fileExists) {
                const stat = await fs.stat(filePath)
                const now = Date.now()
                
                if (now - stat.mtime.getTime() > maxAge) {
                  if (!dryRun) {
                    await deleteFile(filePath)
                  }
                  results.orphanFiles++
                  console.log(`${dryRun ? '[DRY RUN] ' : ''}删除孤立文件:`, fileName)
                }
              }
            }
          } catch (dirError) {
            console.warn(`目录 ${dir} 不存在或无法访问:`, dirError)
          }
        } catch (error: any) {
          results.errors.push(`清理目录 ${dir} 失败: ${error.message}`)
        }
      }
      
      // 2. 清理过期的上传记录和文件
      const expiredUploads = await db
        .select()
        .from(fileUploadsTable)
        .where(
          and(
            lt(fileUploadsTable.createdAt, new Date(Date.now() - maxAge)),
            eq(fileUploadsTable.status, 'uploaded') // 只清理未被使用的上传文件
          )
        )
      
      for (const upload of expiredUploads) {
        try {
          // 检查文件是否被使用
          const isUsed = await checkFileUsage(upload.id)
          
          if (!isUsed) {
            if (!dryRun) {
              await deleteFile(upload.filePath)
              await db.delete(fileUploadsTable).where(eq(fileUploadsTable.id, upload.id))
            }
            results.expiredUploads++
            console.log(`${dryRun ? '[DRY RUN] ' : ''}删除过期上传:`, upload.originalName)
          }
        } catch (error: any) {
          results.errors.push(`删除过期上传 ${upload.originalName} 失败: ${error.message}`)
        }
      }
      
      // 3. 清理过期的TTS输出文件
      const expiredTtsRequests = await db
        .select()
        .from(ttsRequestsTable)
        .where(
          and(
            lt(ttsRequestsTable.completedAt, new Date(Date.now() - maxAge)),
            eq(ttsRequestsTable.status, 'completed'),
            isNotNull(ttsRequestsTable.outputPath)
          )
        )
      
      for (const ttsRequest of expiredTtsRequests) {
        if (ttsRequest.outputPath) {
          try {
            if (!dryRun) {
              await deleteFile(ttsRequest.outputPath)
              await db
                .update(ttsRequestsTable)
                .set({ outputPath: null })
                .where(eq(ttsRequestsTable.id, ttsRequest.id))
            }
            results.expiredTtsOutputs++
            console.log(`${dryRun ? '[DRY RUN] ' : ''}删除过期TTS输出:`, ttsRequest.id)
          } catch (error: any) {
            results.errors.push(`删除过期TTS输出 ${ttsRequest.id} 失败: ${error.message}`)
          }
        }
      }
      
      // 4. 清理临时文件夹
      try {
        if (!dryRun) {
          await cleanupOldFiles(path.join(process.cwd(), 'uploads/temp'), maxAge)
        }
        results.expiredTemp = 1
      } catch (error: any) {
        results.errors.push(`清理临时文件失败: ${error.message}`)
      }
      
      console.log('文件清理任务完成:', results)
      
      return NextResponse.json({
        success: true,
        data: results,
        message: `文件清理${dryRun ? '预览' : ''}完成`
      })
      
    } catch (error: any) {
      console.error('文件清理任务失败:', error)
      return NextResponse.json({
        success: false,
        error: '文件清理任务失败',
        message: error.message,
        data: results
      }, { status: 500 })
    }
    
  } catch (error: any) {
    console.error('文件清理API失败:', error)
    return NextResponse.json({
      success: false,
      error: '文件清理失败',
      message: error.message
    }, { status: 500 })
  }
}

// 检查文件是否被使用
async function checkFileUsage(fileId: string): Promise<boolean> {
  try {
    // 检查语音文件使用情况  
    const voiceFileUsage = await db
      .select({ count: count() })
      .from(voiceFilesTable)
      .where(eq(voiceFilesTable.filePath, fileId))
    
    if (voiceFileUsage[0]?.count > 0) return true
    
    // 检查模型封面使用情况
    const modelCoverUsage = await db
      .select({ count: count() })
      .from(modelsTable)
      .where(eq(modelsTable.coverImagePath, fileId))
    
    if (modelCoverUsage[0]?.count > 0) return true
    
    return false
    
  } catch (error) {
    console.error('检查文件使用情况失败:', error)
    return true // 出错时保守处理，认为文件正在被使用
  }
}

// 获取存储统计信息
export async function GET() {
  try {
    const [
      totalFiles,
      totalVoiceFiles,
      totalTtsOutputs,
      totalSize,
      recentUploads
    ] = await Promise.all([
      db.select({ count: count() }).from(fileUploadsTable),
      db.select({ count: count() }).from(voiceFilesTable),
      db.select({ count: count() }).from(ttsRequestsTable).where(isNotNull(ttsRequestsTable.outputPath)),
      db.select({ 
        totalSize: sql<number>`COALESCE(SUM(${fileUploadsTable.size}), 0)`.as('total_size'),
        fileCount: count(fileUploadsTable.id).as('file_count')
      }).from(fileUploadsTable),
      db.select({
        id: fileUploadsTable.id,
        originalName: fileUploadsTable.originalName,
        size: fileUploadsTable.size,
        mimeType: fileUploadsTable.mimeType,
        purpose: fileUploadsTable.purpose,
        createdAt: fileUploadsTable.createdAt
      }).from(fileUploadsTable)
        .orderBy(desc(fileUploadsTable.createdAt))
        .limit(5)
    ])
    
    return NextResponse.json({
      success: true,
      data: {
        statistics: {
          totalFiles: totalFiles[0]?.count || 0,
          totalVoiceFiles: totalVoiceFiles[0]?.count || 0,
          totalTtsOutputs: totalTtsOutputs[0]?.count || 0,
          totalSize: totalSize[0]?.totalSize || 0,
          fileCount: totalSize[0]?.fileCount || 0
        },
        recentUploads
      }
    })
    
  } catch (error: any) {
    console.error('获取存储统计失败:', error)
    return NextResponse.json({
      success: false,
      error: '获取存储统计失败',
      message: error.message
    }, { status: 500 })
  }
}