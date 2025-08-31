import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { settingsTable } from '@/db/schema'
import { eq, desc } from 'drizzle-orm'
import { FishAudioClient } from '@/lib/fish-audio-client'

// 获取当前API Key设置
export async function GET() {
  try {
    const settingsResult = await db.select().from(settingsTable)
      .orderBy(desc(settingsTable.createdAt))
      .limit(1)
    const settings = settingsResult[0]

    if (!settings) {
      return NextResponse.json({
        success: true,
        hasKey: false,
        isValid: null,
        data: null,
        message: '未找到API Key配置'
      })
    }

    // 不返回实际的API Key，只返回验证状态
    return NextResponse.json({
      success: true,
      hasKey: !!settings.apiKey,
      isValid: settings.isValid,
      lastValidatedAt: settings.lastValidatedAt,
      data: {
        id: settings.id,
        hasApiKey: !!settings.apiKey,
        isValid: settings.isValid,
        lastValidatedAt: settings.lastValidatedAt,
        createdAt: settings.createdAt,
        updatedAt: settings.updatedAt
      }
    })
  } catch (error: any) {
    console.error('获取API Key设置失败:', error)
    return NextResponse.json({
      success: false,
      error: '获取API Key设置失败',
      message: error.message
    }, { status: 500 })
  }
}

// 保存或更新API Key
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { apiKey } = body

    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length === 0) {
      return NextResponse.json({
        success: false,
        error: 'API Key不能为空'
      }, { status: 400 })
    }

    // 验证API Key
    console.log('验证API Key...')
    const client = new FishAudioClient(apiKey.trim())
    const validationResult = await client.validateApiKey()

    if (!validationResult.success) {
      return NextResponse.json({
        success: false,
        error: 'API Key验证失败',
        message: validationResult.error
      }, { status: 400 })
    }

    // 删除旧的设置（保持只有一个活跃的API Key）
    await db.delete(settingsTable)

    // 保存新的API Key
    const [settings] = await db.insert(settingsTable).values({
      apiKey: apiKey.trim(),
      isValid: true,
      lastValidatedAt: new Date().toISOString()
    }).returning()

    console.log('API Key保存成功:', settings.id)

    return NextResponse.json({
      success: true,
      valid: settings.isValid,
      hasKey: true,
      isValid: settings.isValid,
      data: {
        id: settings.id,
        hasApiKey: true,
        isValid: settings.isValid,
        lastValidatedAt: settings.lastValidatedAt,
        createdAt: settings.createdAt,
        updatedAt: settings.updatedAt
      },
      message: 'API Key保存成功'
    })
  } catch (error: any) {
    console.error('保存API Key失败:', error)
    return NextResponse.json({
      success: false,
      error: '保存API Key失败',
      message: error.message
    }, { status: 500 })
  }
}

// 验证当前API Key
export async function PUT() {
  try {
    const settingsResult = await db.select().from(settingsTable)
      .orderBy(desc(settingsTable.createdAt))
      .limit(1)
    const settings = settingsResult[0]

    if (!settings || !settings.apiKey) {
      return NextResponse.json({
        success: false,
        error: '未找到API Key配置'
      }, { status: 404 })
    }

    // 验证API Key
    console.log('重新验证API Key...')
    const client = new FishAudioClient(settings.apiKey)
    const validationResult = await client.validateApiKey()

    // 更新验证状态
    const [updatedSettings] = await db.update(settingsTable)
      .set({
        isValid: validationResult.success,
        lastValidatedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
      .where(eq(settingsTable.id, settings.id))
      .returning()

    return NextResponse.json({
      success: true,
      data: {
        id: updatedSettings.id,
        hasApiKey: true,
        isValid: updatedSettings.isValid,
        lastValidatedAt: updatedSettings.lastValidatedAt,
        validationError: validationResult.success ? undefined : validationResult.error
      },
      message: validationResult.success ? 'API Key验证成功' : 'API Key验证失败'
    })
  } catch (error: any) {
    console.error('验证API Key失败:', error)
    return NextResponse.json({
      success: false,
      error: '验证API Key失败',
      message: error.message
    }, { status: 500 })
  }
}

// 删除API Key
export async function DELETE() {
  try {
    await db.delete(settingsTable)

    return NextResponse.json({
      success: true,
      message: 'API Key删除成功'
    })
  } catch (error: any) {
    console.error('删除API Key失败:', error)
    return NextResponse.json({
      success: false,
      error: '删除API Key失败',
      message: error.message
    }, { status: 500 })
  }
}