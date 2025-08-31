import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { fileUploadsTable } from '@/db/schema'
import { eq, desc, and, count } from 'drizzle-orm'
import { 
  saveFile, 
  generateFileName, 
  validateFileType, 
  SUPPORTED_AUDIO_TYPES, 
  SUPPORTED_IMAGE_TYPES, 
  MAX_FILE_SIZE 
} from '@/lib/file-utils'

// 文件上传API
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const purpose = formData.get('purpose') as string || 'voice'
    
    if (!file) {
      return NextResponse.json({
        success: false,
        error: '未提供文件'
      }, { status: 400 })
    }
    
    // 验证文件大小
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({
        success: false,
        error: '文件大小超过限制 (50MB)'
      }, { status: 400 })
    }
    
    // 验证文件类型
    let allowedTypes: string[] = []
    switch (purpose) {
      case 'voice':
      case 'audio':
        allowedTypes = SUPPORTED_AUDIO_TYPES
        break
      case 'cover':
        allowedTypes = SUPPORTED_IMAGE_TYPES
        break
      default:
        return NextResponse.json({
          success: false,
          error: '不支持的文件用途'
        }, { status: 400 })
    }
    
    if (!validateFileType(file.type, allowedTypes)) {
      return NextResponse.json({
        success: false,
        error: `不支持的文件格式: ${file.type}`
      }, { status: 400 })
    }
    
    console.log('上传文件:', { 
      name: file.name, 
      type: file.type, 
      size: file.size, 
      purpose 
    })
    
    // 生成文件名并保存
    const fileName = generateFileName(file.name)
    const fileBuffer = Buffer.from(await file.arrayBuffer())
    const filePath = await saveFile(fileBuffer, fileName, purpose)
    
    // 保存文件记录到数据库
    const fileUploadResult = await db
      .insert(fileUploadsTable)
      .values({
        fileName,
        originalName: file.name,
        filePath,
        size: file.size,
        mimeType: file.type,
        purpose,
        status: 'uploaded'
      })
      .returning()
    
    const fileUpload = fileUploadResult[0]
    
    console.log('文件上传成功:', fileUpload.id)
    
    return NextResponse.json({
      success: true,
      data: {
        id: fileUpload.id,
        fileName: fileUpload.fileName,
        originalName: fileUpload.originalName,
        size: fileUpload.size,
        mimeType: fileUpload.mimeType,
        purpose: fileUpload.purpose,
        status: fileUpload.status,
        createdAt: fileUpload.createdAt
      },
      message: '文件上传成功'
    })
    
  } catch (error: any) {
    console.error('文件上传失败:', error)
    return NextResponse.json({
      success: false,
      error: '文件上传失败',
      message: error.message
    }, { status: 500 })
  }
}

// 获取文件列表
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const purpose = url.searchParams.get('purpose')
    const status = url.searchParams.get('status')
    
    const skip = (page - 1) * limit
    
    // 构建查询条件
    const conditions = []
    
    if (purpose && ['voice', 'cover', 'audio'].includes(purpose)) {
      conditions.push(eq(fileUploadsTable.purpose, purpose))
    }
    
    if (status && ['uploaded', 'processing', 'completed', 'failed'].includes(status)) {
      conditions.push(eq(fileUploadsTable.status, status))
    }
    
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined
    
    // 查询数据
    const [files, totalResult] = await Promise.all([
      db.select()
        .from(fileUploadsTable)
        .where(whereClause)
        .orderBy(desc(fileUploadsTable.createdAt))
        .limit(limit)
        .offset(skip),
      db.select({ count: count() })
        .from(fileUploadsTable)
        .where(whereClause)
    ])
    
    const total = totalResult[0]?.count || 0
    
    return NextResponse.json({
      success: true,
      data: {
        files: files.map(file => ({
          id: file.id,
          fileName: file.fileName,
          originalName: file.originalName,
          size: file.size,
          mimeType: file.mimeType,
          purpose: file.purpose,
          status: file.status,
          createdAt: file.createdAt,
          updatedAt: file.updatedAt
        })),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    })
    
  } catch (error: any) {
    console.error('获取文件列表失败:', error)
    return NextResponse.json({
      success: false,
      error: '获取文件列表失败',
      message: error.message
    }, { status: 500 })
  }
}