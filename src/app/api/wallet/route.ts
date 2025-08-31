import { NextRequest, NextResponse } from 'next/server'
import { requireFishAudioClient } from '@/lib/get-fish-client'

// 获取钱包余额信息
export async function GET(request: NextRequest) {
  try {
    // 获取Fish Audio客户端
    const fishClient = await requireFishAudioClient()
    
    console.log('开始检查Fish Audio账户余额...')
    
    // 获取钱包信息
    const walletResult = await fishClient.getWalletInfo('self')
    
    if (!walletResult.success) {
      return NextResponse.json({
        success: false,
        error: '获取账户余额失败',
        message: walletResult.error
      }, { status: 500 })
    }
    
    const creditData = walletResult.data.api_credit
    
    return NextResponse.json({
      success: true,
      data: {
        credit: creditData.credit || '0',
        user_id: creditData.user_id,
        has_free_credit: creditData.has_free_credit || false,
        created_at: creditData.created_at,
        updated_at: creditData.updated_at,
        package: walletResult.data.package,
        message: `当前API余额: ${creditData.credit || '0'} 点`
      }
    })

  } catch (error: any) {
    console.error('获取钱包信息失败:', error)
    
    if (error.message?.includes('未配置有效的Fish Audio API Key')) {
      return NextResponse.json({
        success: false,
        error: 'API Key未配置',
        message: '请先在设置中配置有效的Fish Audio API Key'
      }, { status: 401 })
    }
    
    return NextResponse.json({
      success: false,
      error: '获取钱包信息失败',
      message: error.message
    }, { status: 500 })
  }
}