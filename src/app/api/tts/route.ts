import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { modelsTable, ttsRequestsTable } from '@/db/schema'
import { eq, desc, and, count } from 'drizzle-orm'
import { requireFishAudioClient } from '@/lib/get-fish-client'
import { saveFile, generateFileName } from '@/lib/file-utils'
import { FishAudioTTSRequest } from '@/types'
import path from 'path'

// 创建TTS请求
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      modelId,
      text,
      format = 'mp3',
      mp3Bitrate = 128,
      normalize = true,
      latency = 'normal',
      temperature = 0.7,
      topP = 0.7,
      chunkLength = 200,
      useReference = false,
      referenceAudio,
      referenceText
    } = body

    // 验证必填字段
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return NextResponse.json({
        success: false,
        error: '文本内容不能为空'
      }, { status: 400 })
    }

    if (text.length > 5000) {
      return NextResponse.json({
        success: false,
        error: '文本长度不能超过5000个字符'
      }, { status: 400 })
    }

    // 验证格式
    if (!['mp3', 'wav', 'opus'].includes(format)) {
      return NextResponse.json({
        success: false,
        error: '不支持的音频格式'
      }, { status: 400 })
    }

    // 验证延迟设置
    if (!['normal', 'balanced'].includes(latency)) {
      return NextResponse.json({
        success: false,
        error: '不支持的延迟设置'
      }, { status: 400 })
    }

    let model = null
    let fishModelId = null

    // 如果提供了modelId，验证模型存在
    if (modelId) {
      const models = await db.select()
        .from(modelsTable)
        .where(eq(modelsTable.id, modelId))
        .limit(1)
      
      model = models[0] || null

      if (!model) {
        return NextResponse.json({
          success: false,
          error: '指定的模型不存在'
        }, { status: 404 })
      }

      if (model.status !== 'completed') {
        return NextResponse.json({
          success: false,
          error: '模型还未训练完成，无法使用'
        }, { status: 400 })
      }

      fishModelId = model.fishAudioId
    }

    console.log('开始TTS转换:', { modelId, textLength: text.length, format })

    // 获取Fish Audio客户端
    const fishClient = await requireFishAudioClient()

    // 创建TTS请求记录
    const [ttsRequest] = await db.insert(ttsRequestsTable).values({
      modelId: modelId || null,
      text: text.trim(),
      format,
      mp3Bitrate,
      status: 'processing',
      normalize,
      latency,
      temperature,
      topP,
      chunkLength
    }).returning()

    try {
      // 准备Fish Audio TTS请求
      const fishTTSRequest: FishAudioTTSRequest = {
        text: text.trim(),
        format,
        normalize,
        latency,
        temperature,
        top_p: topP,
        chunk_length: chunkLength
      }

      // 设置音频格式相关参数
      if (format === 'mp3') {
        fishTTSRequest.mp3_bitrate = mp3Bitrate
      }

      // 如果使用自定义模型
      if (fishModelId) {
        fishTTSRequest.reference_id = fishModelId
      }

      // 如果使用参考音频
      if (useReference && referenceAudio && referenceText) {
        fishTTSRequest.references = [{
          audio: referenceAudio,
          text: referenceText
        }]
      }

      console.log('调用Fish Audio TTS API...')

      // 调用Fish Audio TTS API
      const ttsResult = await fishClient.textToSpeech(fishTTSRequest)

      if (!ttsResult.success) {
        // 更新请求状态为失败
        await db.update(ttsRequestsTable)
          .set({
            status: 'failed',
            errorMessage: ttsResult.error,
            updatedAt: new Date().toISOString()
          })
          .where(eq(ttsRequestsTable.id, ttsRequest.id))

        return NextResponse.json({
          success: false,
          error: 'TTS转换失败',
          message: ttsResult.error
        }, { status: 500 })
      }

      if (!ttsResult.audioBuffer) {
        throw new Error('未收到音频数据')
      }

      console.log('TTS转换成功，保存音频文件...')

      // 生成输出文件名
      const fileName = generateFileName(`tts_${Date.now()}.${format}`)
      const outputPath = await saveFile(
        Buffer.from(ttsResult.audioBuffer), 
        fileName, 
        'tts'
      )

      // 更新TTS请求记录
      const [updatedTtsRequest] = await db.update(ttsRequestsTable)
        .set({
          status: 'completed',
          outputPath,
          duration: ttsResult.duration,
          completedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })
        .where(eq(ttsRequestsTable.id, ttsRequest.id))
        .returning()

      console.log('TTS请求完成:', updatedTtsRequest.id)

      // 返回成功响应，包含音频数据
      return new NextResponse(ttsResult.audioBuffer, {
        status: 200,
        headers: {
          'Content-Type': `audio/${format}`,
          'Content-Disposition': `attachment; filename="${fileName}"`,
          'X-TTS-Request-Id': ttsRequest.id,
          'X-TTS-Model-Id': modelId || 'default',
          'X-TTS-Duration': ttsResult.duration?.toString() || 'unknown'
        }
      })

    } catch (error: any) {
      console.error('TTS转换过程中发生错误:', error)

      // 更新请求状态为失败
      await db.update(ttsRequestsTable)
        .set({
          status: 'failed',
          errorMessage: error.message,
          updatedAt: new Date().toISOString()
        })
        .where(eq(ttsRequestsTable.id, ttsRequest.id))

      throw error
    }

  } catch (error: any) {
    console.error('TTS API失败:', error)

    if (error.message.includes('未配置有效的Fish Audio API Key')) {
      return NextResponse.json({
        success: false,
        error: 'API Key未配置',
        message: '请先在设置中配置有效的Fish Audio API Key'
      }, { status: 401 })
    }

    return NextResponse.json({
      success: false,
      error: 'TTS转换失败',
      message: error.message
    }, { status: 500 })
  }
}

// 获取TTS请求历史
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const status = url.searchParams.get('status')
    const modelId = url.searchParams.get('modelId')

    const skip = (page - 1) * limit

    // 构建查询条件
    let whereConditions = []

    if (status && ['pending', 'processing', 'completed', 'failed'].includes(status)) {
      whereConditions.push(eq(ttsRequestsTable.status, status))
    }

    if (modelId) {
      whereConditions.push(eq(ttsRequestsTable.modelId, modelId))
    }

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined

    // 查询数据
    const ttsRequestsQuery = db.select({
      id: ttsRequestsTable.id,
      modelId: ttsRequestsTable.modelId,
      text: ttsRequestsTable.text,
      format: ttsRequestsTable.format,
      status: ttsRequestsTable.status,
      duration: ttsRequestsTable.duration,
      errorMessage: ttsRequestsTable.errorMessage,
      createdAt: ttsRequestsTable.createdAt,
      completedAt: ttsRequestsTable.completedAt,
      modelName: modelsTable.name,
      modelFishAudioId: modelsTable.fishAudioId
    })
    .from(ttsRequestsTable)
    .leftJoin(modelsTable, eq(ttsRequestsTable.modelId, modelsTable.id))
    .orderBy(desc(ttsRequestsTable.createdAt))
    .limit(limit)
    .offset(skip)
    
    if (whereClause) {
      ttsRequestsQuery.where(whereClause)
    }
    
    const countQuery = db.select({ count: count() }).from(ttsRequestsTable)
    if (whereClause) {
      countQuery.where(whereClause)
    }
    
    const [ttsRequests, totalResult] = await Promise.all([
      ttsRequestsQuery,
      countQuery
    ])
    
    const total = totalResult[0].count

    return NextResponse.json({
      success: true,
      data: {
        requests: ttsRequests.map(req => ({
          id: req.id,
          text: req.text.length > 100 ? req.text.substring(0, 100) + '...' : req.text,
          fullText: req.text,
          format: req.format,
          status: req.status,
          duration: req.duration,
          errorMessage: req.errorMessage,
          model: req.modelId ? {
            id: req.modelId,
            name: req.modelName,
            fishAudioId: req.modelFishAudioId
          } : null,
          createdAt: req.createdAt,
          completedAt: req.completedAt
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
    console.error('获取TTS请求历史失败:', error)
    return NextResponse.json({
      success: false,
      error: '获取TTS请求历史失败',
      message: error.message
    }, { status: 500 })
  }
}