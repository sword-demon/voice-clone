import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireFishAudioClient } from '@/lib/get-fish-client'
import { FishAudioTTSRequest } from '@/types'

// 流式TTS API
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
      chunkLength = 200
    } = body

    // 验证必填字段
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return NextResponse.json({
        success: false,
        error: '文本内容不能为空'
      }, { status: 400 })
    }

    if (text.length > 10000) {
      return NextResponse.json({
        success: false,
        error: '流式TTS文本长度不能超过10000个字符'
      }, { status: 400 })
    }

    let model = null
    let fishModelId = null

    // 如果提供了modelId，验证模型存在
    if (modelId) {
      model = await prisma.model.findUnique({
        where: { id: modelId }
      })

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

    console.log('开始流式TTS转换:', { modelId, textLength: text.length, format })

    // 获取Fish Audio客户端
    const fishClient = await requireFishAudioClient()

    // 创建TTS请求记录
    const ttsRequest = await prisma.tTSRequest.create({
      data: {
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
      }
    })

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

    // 创建可读流
    const stream = new ReadableStream({
      async start(controller) {
        try {
          console.log('开始流式处理...')
          
          const audioChunks: ArrayBuffer[] = []
          let totalSize = 0

          // 调用流式TTS API
          const streamResult = await fishClient.textToSpeechStream(
            fishTTSRequest,
            (chunk: ArrayBuffer) => {
              // 发送音频块给客户端
              controller.enqueue(new Uint8Array(chunk))
              
              // 保存块用于后续存储
              audioChunks.push(chunk)
              totalSize += chunk.byteLength
            }
          )

          if (!streamResult.success) {
            controller.error(new Error(streamResult.error))
            return
          }

          // 完成流
          controller.close()

          // 更新TTS请求状态
          await prisma.tTSRequest.update({
            where: { id: ttsRequest.id },
            data: {
              status: 'completed',
              completedAt: new Date(),
              updatedAt: new Date()
            }
          })

          console.log('流式TTS转换完成:', { requestId: ttsRequest.id, totalSize })

        } catch (error: any) {
          console.error('流式TTS处理错误:', error)
          
          // 更新请求状态为失败
          try {
            await prisma.tTSRequest.update({
              where: { id: ttsRequest.id },
              data: {
                status: 'failed',
                errorMessage: error.message,
                updatedAt: new Date()
              }
            })
          } catch (dbError) {
            console.error('更新TTS请求状态失败:', dbError)
          }

          controller.error(error)
        }
      },

      cancel() {
        console.log('流式TTS被客户端取消')
        // 这里可以添加清理逻辑
      }
    })

    // 返回流响应
    return new NextResponse(stream, {
      status: 200,
      headers: {
        'Content-Type': `audio/${format}`,
        'Transfer-Encoding': 'chunked',
        'X-TTS-Request-Id': ttsRequest.id,
        'X-TTS-Model-Id': modelId || 'default',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type'
      }
    })

  } catch (error: any) {
    console.error('流式TTS API失败:', error)

    if (error.message.includes('未配置有效的Fish Audio API Key')) {
      return NextResponse.json({
        success: false,
        error: 'API Key未配置',
        message: '请先在设置中配置有效的Fish Audio API Key'
      }, { status: 401 })
    }

    return NextResponse.json({
      success: false,
      error: '流式TTS转换失败',
      message: error.message
    }, { status: 500 })
  }
}