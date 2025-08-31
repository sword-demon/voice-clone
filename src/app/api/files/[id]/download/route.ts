import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { fileUploadsTable } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { promises as fs } from 'fs'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // 查找文件记录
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
    
    try {
      // 读取文件
      const fileBuffer = await fs.readFile(file.filePath)
      
      // 设置响应头
      const headers = new Headers()
      headers.set('Content-Type', file.mimeType)
      headers.set('Content-Disposition', `attachment; filename="${file.originalName}"`)
      headers.set('Content-Length', fileBuffer.length.toString())
      headers.set('X-File-ID', file.id)
      headers.set('X-File-Purpose', file.purpose)
      
      return new NextResponse(fileBuffer as BodyInit, {
        status: 200,
        headers
      })
      
    } catch (fileError) {
      console.error('读取文件失败:', fileError)
      return NextResponse.json({
        success: false,
        error: '文件不存在或已损坏'
      }, { status: 404 })
    }
    
  } catch (error: any) {
    console.error('下载文件失败:', error)
    return NextResponse.json({
      success: false,
      error: '下载失败',
      message: error.message
    }, { status: 500 })
  }
}