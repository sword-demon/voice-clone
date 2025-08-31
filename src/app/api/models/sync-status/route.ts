import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { modelsTable } from '@/db/schema'
import { eq, and, or } from 'drizzle-orm'
import { requireFishAudioClient } from '@/lib/get-fish-client'

// Fish Audio 状态映射到本地状态
const STATUS_MAPPING = {
  'created': 'processing',      // Fish Audio刚创建 -> 本地处理中
  'training': 'processing',     // Fish Audio训练中 -> 本地处理中
  'trained': 'completed',       // Fish Audio训练完成 -> 本地完成 ⭐ 关键修正
  'completed': 'completed',     // Fish Audio完成 -> 本地完成
  'failed': 'failed'           // Fish Audio失败 -> 本地失败
} as const

// 同步单个模型状态
export async function POST(request: NextRequest) {
  try {
    const { modelId } = await request.json()
    
    if (!modelId) {
      return NextResponse.json({
        success: false,
        error: '模型ID不能为空'
      }, { status: 400 })
    }

    // 获取Fish Audio客户端
    const fishClient = await requireFishAudioClient()
    
    // 从本地数据库获取模型信息
    const localModels = await db.select()
      .from(modelsTable)
      .where(eq(modelsTable.id, modelId))
      .limit(1)
    
    const localModel = localModels[0]
    if (!localModel) {
      return NextResponse.json({
        success: false,
        error: '模型不存在'
      }, { status: 404 })
    }

    // 从Fish Audio API获取最新状态
    const fishResult = await fishClient.getModel(localModel.fishAudioId)
    
    if (!fishResult.success) {
      return NextResponse.json({
        success: false,
        error: `获取Fish Audio模型状态失败: ${fishResult.error}`
      }, { status: 500 })
    }

    const fishModel = fishResult.data!
    const fishState = fishModel.state as keyof typeof STATUS_MAPPING
    const newStatus = STATUS_MAPPING[fishState] || 'processing'

    // 更新本地模型状态
    if (localModel.status !== newStatus) {
      const [updatedModel] = await db.update(modelsTable)
        .set({
          status: newStatus,
          updatedAt: new Date().toISOString()
        })
        .where(eq(modelsTable.id, modelId))
        .returning()

      console.log(`模型 ${modelId} 状态更新: ${localModel.status} -> ${newStatus}`)

      return NextResponse.json({
        success: true,
        data: {
          id: updatedModel.id,
          name: updatedModel.name,
          status: updatedModel.status,
          fishState: fishState,
          updated: true,
          message: `状态已更新为: ${newStatus}`
        }
      })
    } else {
      return NextResponse.json({
        success: true,
        data: {
          id: localModel.id,
          name: localModel.name,
          status: localModel.status,
          fishState: fishState,
          updated: false,
          message: '状态无变化'
        }
      })
    }

  } catch (error: any) {
    console.error('同步模型状态失败:', error)
    
    if (error.message?.includes('未配置有效的Fish Audio API Key')) {
      return NextResponse.json({
        success: false,
        error: 'API Key未配置',
        message: '请先在设置中配置有效的Fish Audio API Key'
      }, { status: 401 })
    }
    
    return NextResponse.json({
      success: false,
      error: '同步模型状态失败',
      message: error.message
    }, { status: 500 })
  }
}

// 批量同步所有处理中的模型状态
export async function GET() {
  try {
    // 获取Fish Audio客户端
    const fishClient = await requireFishAudioClient()
    
    // 获取所有处理中的模型
    const processingModels = await db.select()
      .from(modelsTable)
      .where(or(
        eq(modelsTable.status, 'processing'),
        eq(modelsTable.status, 'pending')
      ))

    if (processingModels.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          updated: 0,
          message: '没有需要同步状态的模型'
        }
      })
    }

    console.log(`找到 ${processingModels.length} 个需要同步状态的模型`)

    let updatedCount = 0
    const results = []

    // 逐个同步模型状态
    for (const model of processingModels) {
      try {
        // 从Fish Audio API获取最新状态
        const fishResult = await fishClient.getModel(model.fishAudioId)
        
        if (fishResult.success) {
          const fishModel = fishResult.data!
          const fishState = fishModel.state as keyof typeof STATUS_MAPPING
          const newStatus = STATUS_MAPPING[fishState] || 'processing'

          // 如果状态有变化，更新本地数据库
          if (model.status !== newStatus) {
            await db.update(modelsTable)
              .set({
                status: newStatus,
                updatedAt: new Date().toISOString()
              })
              .where(eq(modelsTable.id, model.id))

            console.log(`模型 ${model.name} 状态更新: ${model.status} -> ${newStatus}`)
            updatedCount++

            results.push({
              id: model.id,
              name: model.name,
              oldStatus: model.status,
              newStatus: newStatus,
              fishState: fishState
            })
          }
        } else {
          console.error(`获取模型 ${model.name} 状态失败:`, fishResult.error)
        }
      } catch (error: any) {
        console.error(`同步模型 ${model.name} 状态失败:`, error)
      }
      
      // 避免API请求过于频繁
      await new Promise(resolve => setTimeout(resolve, 500))
    }

    return NextResponse.json({
      success: true,
      data: {
        total: processingModels.length,
        updated: updatedCount,
        results,
        message: `成功同步 ${updatedCount} 个模型状态`
      }
    })

  } catch (error: any) {
    console.error('批量同步模型状态失败:', error)
    
    if (error.message?.includes('未配置有效的Fish Audio API Key')) {
      return NextResponse.json({
        success: false,
        error: 'API Key未配置',
        message: '请先在设置中配置有效的Fish Audio API Key'
      }, { status: 401 })
    }
    
    return NextResponse.json({
      success: false,
      error: '批量同步模型状态失败',
      message: error.message
    }, { status: 500 })
  }
}