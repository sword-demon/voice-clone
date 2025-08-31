import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireFishAudioClient } from '@/lib/get-fish-client'
import { deleteFile } from '@/lib/file-utils'

// 获取单个模型详情
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const model = await prisma.model.findUnique({
      where: { id: params.id },
      include: {
        voiceFiles: {
          orderBy: { createdAt: 'asc' }
        },
        ttsRequests: {
          orderBy: { createdAt: 'desc' },
          take: 5 // 只获取最近的5个TTS请求
        }
      }
    })
    
    if (!model) {
      return NextResponse.json({
        success: false,
        error: '模型不存在'
      }, { status: 404 })
    }
    
    // 如果模型状态是processing，尝试从Fish Audio获取最新状态
    if (model.status === 'processing') {
      try {
        const fishClient = await requireFishAudioClient()
        const fishModelResult = await fishClient.getModel(model.fishAudioId)
        
        if (fishModelResult.success && fishModelResult.data) {
          const fishModel = fishModelResult.data
          let newStatus = model.status
          
          // 根据Fish Audio的状态更新本地状态
          if (fishModel.status === 'success') {
            newStatus = 'completed'
          } else if (fishModel.status === 'failed') {
            newStatus = 'failed'
          }
          
          // 如果状态发生变化，更新数据库
          if (newStatus !== model.status) {
            await prisma.model.update({
              where: { id: params.id },
              data: { status: newStatus }
            })
            model.status = newStatus
          }
        }
      } catch (error) {
        console.warn('获取Fish Audio模型状态失败:', error)
      }
    }
    
    return NextResponse.json({
      success: true,
      data: {
        id: model.id,
        name: model.name,
        description: model.description,
        fishAudioId: model.fishAudioId,
        status: model.status,
        type: model.type,
        visibility: model.visibility,
        trainMode: model.trainMode,
        enhanceAudioQuality: model.enhanceAudioQuality,
        language: model.language,
        tags: model.tags ? JSON.parse(model.tags) : [],
        authorId: model.authorId,
        coverImagePath: model.coverImagePath,
        voiceFilesCount: model.voiceFilesCount,
        createdAt: model.createdAt,
        updatedAt: model.updatedAt,
        voiceFiles: model.voiceFiles.map(vf => ({
          id: vf.id,
          fileName: vf.fileName,
          text: vf.text,
          duration: vf.duration,
          size: vf.size,
          mimeType: vf.mimeType,
          createdAt: vf.createdAt
        })),
        recentTtsRequests: model.ttsRequests.map(req => ({
          id: req.id,
          text: req.text.substring(0, 100) + (req.text.length > 100 ? '...' : ''),
          status: req.status,
          format: req.format,
          duration: req.duration,
          createdAt: req.createdAt,
          completedAt: req.completedAt
        }))
      }
    })
    
  } catch (error: any) {
    console.error('获取模型详情失败:', error)
    return NextResponse.json({
      success: false,
      error: '获取模型详情失败',
      message: error.message
    }, { status: 500 })
  }
}

// 更新模型信息
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { name, description, visibility, language, tags } = body
    
    // 验证模型存在
    const existingModel = await prisma.model.findUnique({
      where: { id: params.id }
    })
    
    if (!existingModel) {
      return NextResponse.json({
        success: false,
        error: '模型不存在'
      }, { status: 404 })
    }
    
    // 准备更新数据
    const updateData: any = {}
    
    if (name && typeof name === 'string' && name.trim().length > 0) {
      updateData.name = name.trim()
    }
    
    if (description !== undefined) {
      updateData.description = typeof description === 'string' ? description.trim() || null : null
    }
    
    if (visibility && ['private', 'public'].includes(visibility)) {
      updateData.visibility = visibility
    }
    
    if (language !== undefined) {
      updateData.language = typeof language === 'string' ? language.trim() || null : null
    }
    
    if (tags !== undefined) {
      if (Array.isArray(tags)) {
        updateData.tags = JSON.stringify(tags.filter(tag => typeof tag === 'string' && tag.trim().length > 0))
      } else {
        updateData.tags = null
      }
    }
    
    // 如果没有要更新的字段
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({
        success: false,
        error: '没有提供有效的更新字段'
      }, { status: 400 })
    }
    
    updateData.updatedAt = new Date()
    
    // 更新数据库
    const updatedModel = await prisma.model.update({
      where: { id: params.id },
      data: updateData,
      include: {
        voiceFiles: {
          orderBy: { createdAt: 'asc' }
        }
      }
    })
    
    console.log('模型更新成功:', updatedModel.id)
    
    return NextResponse.json({
      success: true,
      data: {
        id: updatedModel.id,
        name: updatedModel.name,
        description: updatedModel.description,
        fishAudioId: updatedModel.fishAudioId,
        status: updatedModel.status,
        type: updatedModel.type,
        visibility: updatedModel.visibility,
        trainMode: updatedModel.trainMode,
        enhanceAudioQuality: updatedModel.enhanceAudioQuality,
        language: updatedModel.language,
        tags: updatedModel.tags ? JSON.parse(updatedModel.tags) : [],
        authorId: updatedModel.authorId,
        coverImagePath: updatedModel.coverImagePath,
        voiceFilesCount: updatedModel.voiceFilesCount,
        createdAt: updatedModel.createdAt,
        updatedAt: updatedModel.updatedAt,
        voiceFiles: updatedModel.voiceFiles.map(vf => ({
          id: vf.id,
          fileName: vf.fileName,
          text: vf.text,
          duration: vf.duration,
          size: vf.size,
          mimeType: vf.mimeType,
          createdAt: vf.createdAt
        }))
      },
      message: '模型更新成功'
    })
    
  } catch (error: any) {
    console.error('更新模型失败:', error)
    return NextResponse.json({
      success: false,
      error: '更新模型失败',
      message: error.message
    }, { status: 500 })
  }
}

// 删除模型
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // 查找模型及其关联文件
    const model = await prisma.model.findUnique({
      where: { id: params.id },
      include: {
        voiceFiles: true,
        ttsRequests: true
      }
    })
    
    if (!model) {
      return NextResponse.json({
        success: false,
        error: '模型不存在'
      }, { status: 404 })
    }
    
    // 尝试从Fish Audio删除模型
    try {
      const fishClient = await requireFishAudioClient()
      const deleteResult = await fishClient.deleteModel(model.fishAudioId)
      
      if (!deleteResult.success) {
        console.warn('从Fish Audio删除模型失败:', deleteResult.error)
        // 继续删除本地数据，因为可能是网络问题或权限问题
      }
    } catch (error) {
      console.warn('连接Fish Audio删除模型失败:', error)
    }
    
    // 删除本地文件
    const fileDeletionPromises: Promise<void>[] = []
    
    // 删除语音文件
    for (const voiceFile of model.voiceFiles) {
      fileDeletionPromises.push(deleteFile(voiceFile.filePath))
    }
    
    // 删除封面图片
    if (model.coverImagePath) {
      fileDeletionPromises.push(deleteFile(model.coverImagePath))
    }
    
    // 删除TTS输出文件
    for (const ttsRequest of model.ttsRequests) {
      if (ttsRequest.outputPath) {
        fileDeletionPromises.push(deleteFile(ttsRequest.outputPath))
      }
    }
    
    // 等待所有文件删除完成（不抛出错误，因为文件可能已经被删除）
    await Promise.allSettled(fileDeletionPromises)
    
    // 从数据库删除模型（级联删除关联数据）
    await prisma.model.delete({
      where: { id: params.id }
    })
    
    console.log('模型删除成功:', model.id)
    
    return NextResponse.json({
      success: true,
      message: '模型删除成功'
    })
    
  } catch (error: any) {
    console.error('删除模型失败:', error)
    return NextResponse.json({
      success: false,
      error: '删除模型失败',
      message: error.message
    }, { status: 500 })
  }
}