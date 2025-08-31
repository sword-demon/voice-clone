import { promises as fs } from 'fs'
import path from 'path'
import { randomUUID } from 'crypto'

// 支持的音频文件类型
export const SUPPORTED_AUDIO_TYPES = [
  'audio/mpeg',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/aac',
  'audio/ogg',
  'audio/webm',
  'audio/flac'
]

// 支持的图片文件类型
export const SUPPORTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif'
]

// 文件大小限制 (50MB)
export const MAX_FILE_SIZE = 50 * 1024 * 1024

export interface FileInfo {
  fileName: string
  originalName: string
  filePath: string
  size: number
  mimeType: string
}

// 确保上传目录存在
export async function ensureUploadDir(subDir?: string): Promise<string> {
  const baseDir = path.join(process.cwd(), 'uploads')
  const targetDir = subDir ? path.join(baseDir, subDir) : baseDir
  
  try {
    await fs.access(targetDir)
  } catch {
    await fs.mkdir(targetDir, { recursive: true })
  }
  
  return targetDir
}

// 生成唯一文件名
export function generateFileName(originalName: string): string {
  const ext = path.extname(originalName)
  const uuid = randomUUID()
  return `${uuid}${ext}`
}

// 验证文件类型
export function validateFileType(mimeType: string, allowedTypes: string[]): boolean {
  return allowedTypes.includes(mimeType)
}

// 保存文件到本地
export async function saveFile(
  file: ArrayBuffer | Buffer,
  fileName: string,
  subDir?: string
): Promise<string> {
  const uploadDir = await ensureUploadDir(subDir)
  const filePath = path.join(uploadDir, fileName)
  
  await fs.writeFile(filePath, Buffer.from(file as ArrayBuffer))
  return filePath
}

// 删除文件
export async function deleteFile(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath)
  } catch (error) {
    console.warn('删除文件失败:', filePath, error)
  }
}

// 清理过期文件（超过24小时）
export async function cleanupOldFiles(directory: string, maxAge: number = 24 * 60 * 60 * 1000): Promise<void> {
  try {
    const files = await fs.readdir(directory)
    const now = Date.now()
    
    for (const file of files) {
      const filePath = path.join(directory, file)
      const stat = await fs.stat(filePath)
      
      if (now - stat.mtime.getTime() > maxAge) {
        await deleteFile(filePath)
        console.log('清理过期文件:', filePath)
      }
    }
  } catch (error) {
    console.warn('清理过期文件失败:', error)
  }
}

// 从FormData中提取文件
export async function extractFilesFromFormData(formData: FormData): Promise<{
  voiceFiles: { buffer: Buffer; name: string; type: string }[]
  texts: string[]
  coverImage?: { buffer: Buffer; name: string; type: string }
  metadata: Record<string, any>
}> {
  const voiceFiles: { buffer: Buffer; name: string; type: string }[] = []
  const texts: string[] = []
  let coverImage: { buffer: Buffer; name: string; type: string } | undefined
  const metadata: Record<string, any> = {}
  
  for (const [key, value] of Array.from(formData.entries())) {
    if (key === 'voices' && value instanceof File) {
      const buffer = Buffer.from(await value.arrayBuffer())
      voiceFiles.push({
        buffer,
        name: value.name,
        type: value.type
      })
    } else if (key === 'texts' && typeof value === 'string') {
      texts.push(value)
    } else if (key === 'cover_image' && value instanceof File) {
      const buffer = Buffer.from(await value.arrayBuffer())
      coverImage = {
        buffer,
        name: value.name,
        type: value.type
      }
    } else if (typeof value === 'string') {
      metadata[key] = value
    }
  }
  
  return { voiceFiles, texts, coverImage, metadata }
}

// 获取文件的MIME类型
export function getMimeType(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase()
  
  const mimeTypes: Record<string, string> = {
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.aac': 'audio/aac',
    '.ogg': 'audio/ogg',
    '.flac': 'audio/flac',
    '.webm': 'audio/webm',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp'
  }
  
  return mimeTypes[ext] || 'application/octet-stream'
}