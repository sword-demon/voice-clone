import axios, { AxiosInstance, AxiosError } from 'axios'
import FormData from 'form-data'
import * as msgpack from 'msgpack-lite'
import { 
  FishAudioModel, 
  FishAudioCreateModelRequest, 
  FishAudioTTSRequest, 
  APIResponse,
  TTSResponse 
} from '@/types'

export class FishAudioClient {
  private api: AxiosInstance
  private apiKey: string
  
  constructor(apiKey: string, baseUrl: string = 'https://api.fish.audio') {
    this.apiKey = apiKey
    this.api = axios.create({
      baseURL: baseUrl,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 60000 // 60秒超时
    })
    
    // 添加请求拦截器
    this.api.interceptors.request.use(
      (config) => {
        console.log(`Making request to: ${config.method?.toUpperCase()} ${config.url}`)
        return config
      },
      (error) => Promise.reject(error)
    )
    
    // 添加响应拦截器
    this.api.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        console.error('API Request failed:', {
          url: error.config?.url,
          method: error.config?.method,
          status: error.response?.status,
          data: error.response?.data
        })
        return Promise.reject(error)
      }
    )
  }

  // 验证API Key
  async validateApiKey(): Promise<APIResponse<boolean>> {
    try {
      // 尝试获取模型列表来验证API key
      const response = await this.api.get('/model', {
        params: { page_size: 1, self: true }
      })
      return {
        success: true,
        data: true
      }
    } catch (error: any) {
      const axiosError = error as AxiosError
      return {
        success: false,
        data: false,
        error: `API Key验证失败: ${axiosError.response?.status === 401 ? '无效的API Key' : axiosError.message}`,
        code: axiosError.response?.status?.toString()
      }
    }
  }

  // 获取模型列表
  async getModels(params?: {
    page_size?: number
    page_number?: number
    self?: boolean
    title?: string
    tag?: string
    sort_by?: 'score' | 'task_count' | 'created_at'
  }): Promise<APIResponse<FishAudioModel[]>> {
    try {
      // 默认只获取自己的模型
      const queryParams = {
        page_size: 50, // 增加默认页面大小
        page_number: 1,
        self: true,    // 只获取自己的模型
        sort_by: 'created_at', // 按创建时间排序
        ...params
      }
      
      const response = await this.api.get('/model', { params: queryParams })
      return {
        success: true,
        data: response.data.items || response.data
      }
    } catch (error: any) {
      const axiosError = error as AxiosError
      return {
        success: false,
        error: `获取模型列表失败: ${axiosError.message}`,
        code: axiosError.response?.status?.toString()
      }
    }
  }

  // 创建模型 - 使用multipart/form-data
  async createModel(request: FishAudioCreateModelRequest): Promise<APIResponse<string>> {
    try {
      const formData = new FormData()
      
      // 添加必填字段
      formData.append('title', request.title)
      formData.append('visibility', request.visibility || 'private')
      formData.append('type', request.type || 'tts')
      formData.append('train_mode', request.train_mode || 'fast')
      formData.append('enhance_audio_quality', (request.enhance_audio_quality !== false).toString())
      
      // 添加可选字段
      if (request.description) {
        formData.append('description', request.description)
      }
      
      // 添加音频文件
      request.voices.forEach((voice, index) => {
        formData.append('voices', voice, `voice_${index}.wav`)
      })
      
      // 添加对应的文本
      request.texts.forEach(text => {
        formData.append('texts', text)
      })
      
      // 添加封面图片
      if (request.cover_image) {
        formData.append('cover_image', request.cover_image, 'cover.jpg')
      }

      const response = await this.api.post('/model', formData, {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${this.apiKey}`
        },
        timeout: 300000 // 5分钟超时，模型创建可能需要较长时间
      })
      
      console.log('Fish Audio API响应:', response.data)
      
      // 检查响应数据结构
      const modelId = response.data?.id || response.data?._id || response.data
      console.log('提取的模型ID:', modelId)
      
      if (!modelId) {
        console.error('无法从响应中提取模型ID:', response.data)
        return {
          success: false,
          error: '创建模型失败: Fish Audio API返回的响应格式异常'
        }
      }
      
      return {
        success: true,
        data: modelId
      }
    } catch (error: any) {
      const axiosError = error as AxiosError
      return {
        success: false,
        error: `创建模型失败: ${axiosError.message}`,
        code: axiosError.response?.status?.toString()
      }
    }
  }

  // 获取模型详情和状态
  async getModel(modelId: string): Promise<APIResponse<FishAudioModel>> {
    try {
      const response = await this.api.get(`/model/${modelId}`)
      return {
        success: true,
        data: response.data
      }
    } catch (error: any) {
      const axiosError = error as AxiosError
      return {
        success: false,
        error: `获取模型详情失败: ${axiosError.message}`,
        code: axiosError.response?.status?.toString()
      }
    }
  }

  // 删除模型
  async deleteModel(modelId: string): Promise<APIResponse<void>> {
    try {
      await this.api.delete(`/model/${modelId}`)
      return { success: true }
    } catch (error: any) {
      const axiosError = error as AxiosError
      return {
        success: false,
        error: `删除模型失败: ${axiosError.message}`,
        code: axiosError.response?.status?.toString()
      }
    }
  }

  // 文本转语音 - 使用MessagePack格式
  async textToSpeech(request: FishAudioTTSRequest): Promise<TTSResponse> {
    try {
      console.log('TTS请求数据:', JSON.stringify(request, null, 2))
      
      // 使用MessagePack编码请求数据
      const packedData = msgpack.encode(request)
      
      const response = await this.api.post('/v1/tts', packedData, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/msgpack',
          'model': 'speech-1.6' // 根据官方文档，模型应该在header中指定
        },
        responseType: 'arraybuffer',
        timeout: 120000 // 2分钟超时
      })
      
      return {
        success: true,
        audioBuffer: response.data,
        duration: undefined // 可以从响应头获取，如果API提供的话
      }
    } catch (error: any) {
      const axiosError = error as AxiosError
      
      // 获取详细错误信息
      let errorMessage = axiosError.message
      let errorDetails = ''
      
      if (axiosError.response?.data) {
        try {
          // 尝试解析错误响应
          const errorBuffer = Buffer.from(axiosError.response.data)
          const errorText = errorBuffer.toString('utf8')
          const errorData = JSON.parse(errorText)
          errorDetails = errorData.message || errorText
        } catch (parseError) {
          errorDetails = '无法解析错误详情'
        }
      }
      
      console.error('TTS API详细错误:', {
        status: axiosError.response?.status,
        statusText: axiosError.response?.statusText,
        message: errorMessage,
        details: errorDetails
      })
      
      return {
        success: false,
        error: `文本转语音失败: ${errorMessage}${errorDetails ? ` (${errorDetails})` : ''}`,
      }
    }
  }

  // 流式文本转语音 - 适用于长文本
  async textToSpeechStream(
    request: FishAudioTTSRequest, 
    onChunk: (chunk: ArrayBuffer) => void
  ): Promise<APIResponse<void>> {
    try {
      const packedData = msgpack.encode(request)
      
      const response = await this.api.post('/v1/tts', packedData, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/msgpack',
          'model': 'speech-1.6'
        },
        responseType: 'stream',
        timeout: 300000 // 5分钟超时
      })
      
      return new Promise((resolve, reject) => {
        response.data.on('data', (chunk: Buffer) => {
          onChunk(chunk.buffer as ArrayBuffer)
        })
        
        response.data.on('end', () => {
          resolve({ success: true })
        })
        
        response.data.on('error', (error: Error) => {
          reject({
            success: false,
            error: `流式TTS失败: ${error.message}`
          })
        })
      })
    } catch (error: any) {
      const axiosError = error as AxiosError
      return {
        success: false,
        error: `流式TTS失败: ${axiosError.message}`,
        code: axiosError.response?.status?.toString()
      }
    }
  }

  // 语音转文本 (ASR)
  async speechToText(audioData: ArrayBuffer, options?: {
    language?: string
    ignore_timestamps?: boolean
  }): Promise<APIResponse<{ text: string; duration: number; segments?: any[] }>> {
    try {
      const requestData = {
        audio: audioData,
        language: options?.language || 'auto',
        ignore_timestamps: options?.ignore_timestamps !== false
      }
      
      const packedData = msgpack.encode(requestData)
      
      const response = await this.api.post('/v1/asr', packedData, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/msgpack'
        }
      })
      
      return {
        success: true,
        data: response.data
      }
    } catch (error: any) {
      const axiosError = error as AxiosError
      return {
        success: false,
        error: `语音转文本失败: ${axiosError.message}`,
        code: axiosError.response?.status?.toString()
      }
    }
  }

  // 获取钱包余额信息
  async getWalletInfo(userId: string = 'self'): Promise<APIResponse<{ api_credit: any; package?: any }>> {
    try {
      console.log(`正在获取用户 ${userId} 的钱包信息...`)
      
      // 根据官方文档，首先获取API余额
      const creditResponse = await this.api.get(`/wallet/${userId}/api-credit`)
      console.log('API余额响应:', creditResponse.data)
      
      let packageData = null
      try {
        // 尝试获取套餐信息（可选）
        const packageResponse = await this.api.get(`/wallet/${userId}/package`)
        packageData = packageResponse.data
        console.log('套餐信息响应:', packageData)
      } catch (packageError) {
        console.log('套餐信息获取失败（可能没有套餐）:', (packageError as any).message)
      }
      
      return {
        success: true,
        data: {
          api_credit: creditResponse.data,
          package: packageData
        }
      }
    } catch (error: any) {
      const axiosError = error as AxiosError
      console.error('获取钱包信息失败:', {
        status: axiosError.response?.status,
        statusText: axiosError.response?.statusText,
        data: axiosError.response?.data
      })
      
      return {
        success: false,
        error: `获取钱包信息失败: ${axiosError.message}`,
        code: axiosError.response?.status?.toString()
      }
    }
  }
}