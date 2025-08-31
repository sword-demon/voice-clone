export interface Model {
  id: string
  name: string
  description?: string
  fishAudioId: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  type: 'tts' | 'asr'
  visibility: 'private' | 'public'
  trainMode: 'fast' | 'standard'
  enhanceAudioQuality: boolean
  language?: string
  tags?: string
  authorId?: string
  coverImagePath?: string
  voiceFilesCount: number
  createdAt: Date
  updatedAt: Date
}

export interface VoiceFile {
  id: string
  modelId: string
  fileName: string
  filePath: string
  text?: string
  duration?: number
  size?: number
  mimeType?: string
  createdAt: Date
}

export interface TTSRequest {
  id: string
  modelId?: string
  text: string
  format: 'mp3' | 'wav' | 'opus'
  mp3Bitrate: number
  status: 'pending' | 'processing' | 'completed' | 'failed'
  outputPath?: string
  duration?: number
  normalize: boolean
  latency: 'normal' | 'balanced'
  temperature: number
  topP: number
  chunkLength: number
  errorMessage?: string
  createdAt: Date
  updatedAt: Date
  completedAt?: Date
}

export interface Settings {
  id: string
  apiKey: string
  isValid: boolean
  lastValidatedAt?: Date
  createdAt: Date
  updatedAt: Date
}

export interface FileUpload {
  id: string
  fileName: string
  originalName: string
  filePath: string
  size: number
  mimeType: string
  purpose: 'voice' | 'cover' | 'audio'
  status: 'uploaded' | 'processing' | 'completed' | 'failed'
  createdAt: Date
  updatedAt: Date
}

// Fish Audio API 相关接口
export interface FishAudioModel {
  id: string
  title: string
  description?: string
  status: string
  visibility: 'private' | 'public'
  type: 'tts' | 'asr'
  created_at: string
  updated_at: string
  author_id?: string
  language?: string
  tags?: string[]
}

export interface FishAudioCreateModelRequest {
  title: string
  description?: string
  visibility?: 'private' | 'public'
  type?: 'tts'
  train_mode?: 'fast' | 'standard'
  enhance_audio_quality?: boolean
  voices: Buffer[]
  texts: string[]
  cover_image?: Buffer
}

export interface ServeReferenceAudio {
  audio: ArrayBuffer
  text: string
}

export interface FishAudioTTSRequest {
  text: string
  chunk_length?: number
  format?: 'mp3' | 'wav' | 'opus'
  mp3_bitrate?: number
  references?: ServeReferenceAudio[]
  reference_id?: string
  normalize?: boolean
  latency?: 'normal' | 'balanced'
  temperature?: number
  top_p?: number
}

export interface TTSResponse {
  audioBuffer?: ArrayBuffer
  success: boolean
  error?: string
  duration?: number
}

export interface APIResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  code?: string
}