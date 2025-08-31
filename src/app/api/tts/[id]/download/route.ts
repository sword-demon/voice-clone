import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { ttsRequestsTable, modelsTable } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { promises as fs } from 'fs'
import path from 'path'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // 查找TTS请求
    const ttsRequest = await db
      .select({
        id: ttsRequestsTable.id,
        status: ttsRequestsTable.status,
        outputPath: ttsRequestsTable.outputPath,
        format: ttsRequestsTable.format,
        createdAt: ttsRequestsTable.createdAt,
        duration: ttsRequestsTable.duration,
        modelName: modelsTable.name
      })
      .from(ttsRequestsTable)
      .leftJoin(modelsTable, eq(ttsRequestsTable.modelId, modelsTable.id))
      .where(eq(ttsRequestsTable.id, params.id))
      .limit(1)

    const ttsRequestData = ttsRequest[0]

    if (!ttsRequestData) {
      return NextResponse.json({
        success: false,
        error: 'TTS请求不存在'
      }, { status: 404 })
    }

    if (ttsRequestData.status !== 'completed' || !ttsRequestData.outputPath) {
      return NextResponse.json({
        success: false,
        error: 'TTS请求尚未完成或文件不存在'
      }, { status: 400 })
    }

    try {
      // 读取文件
      const fileBuffer = await fs.readFile(ttsRequestData.outputPath)
      
      // 生成下载文件名
      const modelName = ttsRequestData.modelName || 'default'
      const timestamp = new Date(ttsRequestData.createdAt).toISOString().slice(0, 19).replace(/:/g, '-')
      const downloadFileName = `${modelName}_tts_${timestamp}.${ttsRequestData.format}`

      // 设置响应头
      const headers = new Headers()
      headers.set('Content-Type', `audio/${ttsRequestData.format}`)
      headers.set('Content-Disposition', `attachment; filename="${downloadFileName}"`)
      headers.set('Content-Length', fileBuffer.length.toString())
      
      if (ttsRequestData.duration) {
        headers.set('X-Audio-Duration', ttsRequestData.duration.toString())
      }

      return new NextResponse(fileBuffer as BodyInit, {
        status: 200,
        headers
      })

    } catch (fileError) {
      console.error('读取TTS文件失败:', fileError)
      return NextResponse.json({
        success: false,
        error: '音频文件不存在或已损坏'
      }, { status: 404 })
    }

  } catch (error: any) {
    console.error('下载TTS文件失败:', error)
    return NextResponse.json({
      success: false,
      error: '下载失败',
      message: error.message
    }, { status: 500 })
  }
}