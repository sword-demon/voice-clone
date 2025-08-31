import { promises as fs } from 'fs'
import path from 'path'

export enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN',
  INFO = 'INFO',
  DEBUG = 'DEBUG'
}

export interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
  data?: any
  error?: any
  userId?: string
  requestId?: string
  ip?: string
  userAgent?: string
}

class Logger {
  private logDir: string
  private maxLogFiles = 30 // 保留30天的日志
  private maxFileSize = 10 * 1024 * 1024 // 10MB

  constructor() {
    this.logDir = path.join(process.cwd(), 'logs')
    this.ensureLogDir()
  }

  private async ensureLogDir() {
    try {
      await fs.access(this.logDir)
    } catch {
      await fs.mkdir(this.logDir, { recursive: true })
    }
  }

  private getLogFileName(date: Date = new Date()): string {
    const dateStr = date.toISOString().split('T')[0]
    return path.join(this.logDir, `app-${dateStr}.log`)
  }

  private formatLogEntry(entry: LogEntry): string {
    const { timestamp, level, message, data, error, userId, requestId, ip, userAgent } = entry
    
    let logLine = `[${timestamp}] ${level.padEnd(5)} ${message}`
    
    if (requestId) {
      logLine += ` [reqId: ${requestId}]`
    }
    
    if (userId) {
      logLine += ` [userId: ${userId}]`
    }
    
    if (ip) {
      logLine += ` [ip: ${ip}]`
    }
    
    if (data) {
      logLine += ` [data: ${JSON.stringify(data)}]`
    }
    
    if (error) {
      if (error instanceof Error) {
        logLine += ` [error: ${error.message}]`
        if (error.stack) {
          logLine += ` [stack: ${error.stack.replace(/\n/g, '\\n')}]`
        }
      } else {
        logLine += ` [error: ${JSON.stringify(error)}]`
      }
    }
    
    if (userAgent) {
      logLine += ` [ua: ${userAgent}]`
    }
    
    return logLine
  }

  private async writeLog(entry: LogEntry) {
    try {
      await this.ensureLogDir()
      
      const logFile = this.getLogFileName()
      const logLine = this.formatLogEntry(entry) + '\n'
      
      // 检查文件大小，如果超过限制则轮转
      try {
        const stat = await fs.stat(logFile)
        if (stat.size > this.maxFileSize) {
          const timestamp = new Date().toISOString().replace(/:/g, '-').replace(/\./g, '-')
          const rotatedFile = logFile.replace('.log', `-${timestamp}.log`)
          await fs.rename(logFile, rotatedFile)
        }
      } catch (error) {
        // 文件不存在，继续写入
      }
      
      await fs.appendFile(logFile, logLine)
      
      // 清理旧日志文件
      await this.cleanupOldLogs()
      
    } catch (error) {
      console.error('写入日志失败:', error)
    }
  }

  private async cleanupOldLogs() {
    try {
      const files = await fs.readdir(this.logDir)
      const logFiles = files
        .filter(file => file.startsWith('app-') && file.endsWith('.log'))
        .sort()
      
      if (logFiles.length > this.maxLogFiles) {
        const filesToDelete = logFiles.slice(0, logFiles.length - this.maxLogFiles)
        
        for (const file of filesToDelete) {
          try {
            await fs.unlink(path.join(this.logDir, file))
            console.log(`清理旧日志文件: ${file}`)
          } catch (error) {
            console.error(`清理日志文件 ${file} 失败:`, error)
          }
        }
      }
    } catch (error) {
      console.error('清理旧日志失败:', error)
    }
  }

  async log(level: LogLevel, message: string, data?: any, options?: {
    error?: any
    userId?: string
    requestId?: string
    ip?: string
    userAgent?: string
  }) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      data,
      ...options
    }

    // 控制台输出（开发环境）
    if (process.env.NODE_ENV !== 'production') {
      const consoleMessage = this.formatLogEntry(entry)
      switch (level) {
        case LogLevel.ERROR:
          console.error(consoleMessage)
          break
        case LogLevel.WARN:
          console.warn(consoleMessage)
          break
        case LogLevel.INFO:
          console.info(consoleMessage)
          break
        case LogLevel.DEBUG:
          console.log(consoleMessage)
          break
      }
    }

    // 写入日志文件
    await this.writeLog(entry)
  }

  async error(message: string, error?: any, data?: any, options?: {
    userId?: string
    requestId?: string
    ip?: string
    userAgent?: string
  }) {
    await this.log(LogLevel.ERROR, message, data, { error, ...options })
  }

  async warn(message: string, data?: any, options?: {
    userId?: string
    requestId?: string
    ip?: string
    userAgent?: string
  }) {
    await this.log(LogLevel.WARN, message, data, options)
  }

  async info(message: string, data?: any, options?: {
    userId?: string
    requestId?: string
    ip?: string
    userAgent?: string
  }) {
    await this.log(LogLevel.INFO, message, data, options)
  }

  async debug(message: string, data?: any, options?: {
    userId?: string
    requestId?: string
    ip?: string
    userAgent?: string
  }) {
    await this.log(LogLevel.DEBUG, message, data, options)
  }

  // API请求日志
  async apiRequest(method: string, url: string, options?: {
    userId?: string
    requestId?: string
    ip?: string
    userAgent?: string
    body?: any
    query?: any
  }) {
    await this.info(`API ${method} ${url}`, {
      body: options?.body,
      query: options?.query
    }, {
      userId: options?.userId,
      requestId: options?.requestId,
      ip: options?.ip,
      userAgent: options?.userAgent
    })
  }

  // API响应日志
  async apiResponse(method: string, url: string, status: number, duration: number, options?: {
    userId?: string
    requestId?: string
    ip?: string
    response?: any
    error?: any
  }) {
    const level = status >= 400 ? LogLevel.ERROR : status >= 300 ? LogLevel.WARN : LogLevel.INFO
    
    await this.log(level, `API ${method} ${url} ${status} ${duration}ms`, {
      response: options?.response,
      duration
    }, {
      error: options?.error,
      userId: options?.userId,
      requestId: options?.requestId,
      ip: options?.ip
    })
  }

  // Fish Audio API调用日志
  async fishAudioRequest(endpoint: string, method: string, options?: {
    requestId?: string
    modelId?: string
    data?: any
  }) {
    await this.info(`Fish Audio ${method} ${endpoint}`, {
      modelId: options?.modelId,
      data: options?.data
    }, {
      requestId: options?.requestId
    })
  }

  async fishAudioResponse(endpoint: string, method: string, success: boolean, duration: number, options?: {
    requestId?: string
    error?: any
    responseSize?: number
  }) {
    const level = success ? LogLevel.INFO : LogLevel.ERROR
    
    await this.log(level, `Fish Audio ${method} ${endpoint} ${success ? 'SUCCESS' : 'FAILED'} ${duration}ms`, {
      duration,
      responseSize: options?.responseSize
    }, {
      error: options?.error,
      requestId: options?.requestId
    })
  }

  // 获取日志文件列表
  async getLogFiles(): Promise<string[]> {
    try {
      const files = await fs.readdir(this.logDir)
      return files
        .filter(file => file.startsWith('app-') && file.endsWith('.log'))
        .sort()
        .reverse() // 最新的在前面
    } catch (error) {
      console.error('获取日志文件列表失败:', error)
      return []
    }
  }

  // 读取日志文件内容
  async readLogFile(fileName: string, lines?: number): Promise<string[]> {
    try {
      const filePath = path.join(this.logDir, fileName)
      const content = await fs.readFile(filePath, 'utf-8')
      const allLines = content.split('\n').filter(line => line.trim())
      
      if (lines && lines > 0) {
        return allLines.slice(-lines) // 返回最后N行
      }
      
      return allLines
    } catch (error) {
      console.error('读取日志文件失败:', error)
      return []
    }
  }
}

export const logger = new Logger()

// 导出便捷方法
export const logError = logger.error.bind(logger)
export const logWarn = logger.warn.bind(logger)
export const logInfo = logger.info.bind(logger)
export const logDebug = logger.debug.bind(logger)