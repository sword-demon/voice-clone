import { db } from './db'
import { settingsTable } from '@/db/schema'
import { eq, desc } from 'drizzle-orm'
import { FishAudioClient } from './fish-audio-client'

export async function getFishAudioClient(): Promise<FishAudioClient | null> {
  try {
    const settings = await db.select().from(settingsTable)
      .where(eq(settingsTable.isValid, true))
      .orderBy(desc(settingsTable.createdAt))
      .limit(1)
    
    const settingsResult = settings[0]

    if (!settingsResult || !settingsResult.apiKey) {
      console.error('未找到有效的Fish Audio API Key')
      return null
    }

    return new FishAudioClient(settingsResult.apiKey)
  } catch (error) {
    console.error('获取Fish Audio客户端失败:', error)
    return null
  }
}

export async function requireFishAudioClient(): Promise<FishAudioClient> {
  const client = await getFishAudioClient()
  if (!client) {
    throw new Error('未配置有效的Fish Audio API Key，请先在设置中配置')
  }
  return client
}