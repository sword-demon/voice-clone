import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { fileUploadsTable, voiceFilesTable, modelsTable, ttsRequestsTable } from '@/db/schema'
import { eq, like } from 'drizzle-orm'
import { deleteFile } from '@/lib/file-utils'
import { promises as fs } from 'fs'
import path from 'path'

// 获取单个文件信息
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const fileResult = await db
      .select()
      .from(fileUploadsTable)
      .where(eq(fileUploadsTable.id, params.id))
      .limit(1)
    
    const file = fileResult[0]
    
    if (!file) {
      return NextResponse.json({
        success: false,
        error: '文件不存在'
      }, { status: 404 })
    }
    
    return NextResponse.json({
      success: true,
      data: {
        id: file.id,
        fileName: file.fileName,
        originalName: file.originalName,
        size: file.size,
        mimeType: file.mimeType,
        purpose: file.purpose,
        status: file.status,
        createdAt: file.createdAt,
        updatedAt: file.updatedAt
      }
    })
    
  } catch (error: any) {
    console.error('获取文件信息失败:', error)
    return NextResponse.json({
      success: false,
      error: '获取文件信息失败',
      message: error.message
    }, { status: 500 })
  }
}

// 删除文件
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const fileResult = await db
      .select()
      .from(fileUploadsTable)
      .where(eq(fileUploadsTable.id, params.id))
      .limit(1)
    
    const file = fileResult[0]
    
    if (!file) {
      return NextResponse.json({
        success: false,
        error: '文件不存在'
      }, { status: 404 })
    }
    
    // 检查文件是否被使用
    const isUsed = await checkFileUsage(file.id, file.purpose)
    
    if (isUsed.used) {
      return NextResponse.json({
        success: false,
        error: '文件正在被使用，无法删除',
        message: isUsed.message
      }, { status: 400 })
    }
    
    // 删除物理文件
    try {
      await deleteFile(file.filePath)
      console.log('物理文件删除成功:', file.filePath)
    } catch (fileError) {
      console.warn('物理文件删除失败:', fileError)
      // 继续删除数据库记录，因为文件可能已经不存在
    }
    
    // 删除数据库记录
    await db
      .delete(fileUploadsTable)
      .where(eq(fileUploadsTable.id, params.id))
    
    console.log('文件删除成功:', file.id)
    
    return NextResponse.json({
      success: true,
      message: '文件删除成功'
    })
    
  } catch (error: any) {
    console.error('删除文件失败:', error)
    return NextResponse.json({
      success: false,
      error: '删除文件失败',
      message: error.message
    }, { status: 500 })
  }
}

// 检查文件是否被使用
async function checkFileUsage(fileId: string, purpose: string): Promise<{ used: boolean; message?: string }> {
  try {
    switch (purpose) {
      case 'voice':
        // 检查是否有模型使用此语音文件
        const voiceFileUsageResult = await db
          .select({
            id: voiceFilesTable.id,
            modelName: modelsTable.name
          })
          .from(voiceFilesTable)
          .leftJoin(modelsTable, eq(voiceFilesTable.modelId, modelsTable.id))
          .where(like(voiceFilesTable.filePath, `%${fileId}%`))
          .limit(1)
        
        const voiceFileUsage = voiceFileUsageResult[0]
        
        if (voiceFileUsage) {
          return {
            used: true,
            message: `此语音文件正被模型 "${voiceFileUsage.modelName}" 使用`
          }
        }
        break
        
      case 'cover':
        // 检查是否有模型使用此封面图片
        const coverUsageResult = await db
          .select({ name: modelsTable.name })
          .from(modelsTable)
          .where(like(modelsTable.coverImagePath, `%${fileId}%`))
          .limit(1)
        
        const coverUsage = coverUsageResult[0]
        
        if (coverUsage) {
          return {
            used: true,
            message: `此封面图片正被模型 "${coverUsage.name}" 使用`
          }
        }
        break
        
      case 'audio':
        // 检查是否有TTS请求使用此音频文件
        const audioUsageResult = await db
          .select({ id: ttsRequestsTable.id })
          .from(ttsRequestsTable)
          .where(like(ttsRequestsTable.outputPath, `%${fileId}%`))
          .limit(1)
        
        const audioUsage = audioUsageResult[0]
        
        if (audioUsage) {
          return {
            used: true,
            message: '此音频文件是TTS生成的结果，正在被使用'
          }
        }
        break
    }
    
    return { used: false }
    
  } catch (error) {
    console.error('检查文件使用情况失败:', error)
    return { used: false }
  }
}