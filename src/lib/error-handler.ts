import { NextRequest, NextResponse } from 'next/server'
import { logger } from './logger'
import { randomUUID } from 'crypto'

export interface APIError extends Error {
  statusCode?: number
  code?: string
  details?: any
  requestId?: string
}

export class AppError extends Error implements APIError {
  public statusCode: number
  public code?: string
  public details?: any
  public requestId?: string

  constructor(
    message: string,
    statusCode: number = 500,
    code?: string,
    details?: any
  ) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
    this.requestId = randomUUID()

    // 维护正确的堆栈跟踪
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError)
    }
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, 'VALIDATION_ERROR', details)
    this.name = 'ValidationError'
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = '资源') {
    super(`${resource}不存在`, 404, 'NOT_FOUND')
    this.name = 'NotFoundError'
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = '未授权访问') {
    super(message, 401, 'UNAUTHORIZED')
    this.name = 'UnauthorizedError'
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = '禁止访问') {
    super(message, 403, 'FORBIDDEN')
    this.name = 'ForbiddenError'
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = '请求过于频繁，请稍后再试') {
    super(message, 429, 'RATE_LIMIT_EXCEEDED')
    this.name = 'RateLimitError'
  }
}

export class ExternalAPIError extends AppError {
  public provider?: string

  constructor(message: string, provider?: string, details?: any) {
    super(message, 502, 'EXTERNAL_API_ERROR', details)
    this.name = 'ExternalAPIError'
    this.provider = provider
  }
}

// 提取请求信息
function extractRequestInfo(request: NextRequest): {
  method: string
  url: string
  ip: string
  userAgent: string
  requestId: string
} {
  return {
    method: request.method,
    url: request.url,
    ip: request.headers.get('x-forwarded-for') || 
        request.headers.get('x-real-ip') || 
        request.ip || 
        'unknown',
    userAgent: request.headers.get('user-agent') || 'unknown',
    requestId: request.headers.get('x-request-id') || randomUUID()
  }
}

// 全局错误处理函数
export async function handleAPIError(
  error: any,
  request?: NextRequest,
  context?: string
): Promise<NextResponse> {
  const requestInfo = request ? extractRequestInfo(request) : {
    method: 'unknown',
    url: 'unknown',
    ip: 'unknown',
    userAgent: 'unknown',
    requestId: randomUUID()
  }

  let statusCode = 500
  let code = 'INTERNAL_SERVER_ERROR'
  let message = '内部服务器错误'
  let details: any = undefined

  // 处理不同类型的错误
  if (error instanceof AppError) {
    statusCode = error.statusCode
    code = error.code || 'APP_ERROR'
    message = error.message
    details = error.details
    requestInfo.requestId = error.requestId || requestInfo.requestId
  } else if (error.name === 'PrismaClientKnownRequestError') {
    // Prisma 数据库错误
    statusCode = 400
    code = 'DATABASE_ERROR'
    
    switch (error.code) {
      case 'P2002':
        message = '数据已存在，违反唯一约束'
        details = { constraint: error.meta?.target }
        break
      case 'P2025':
        message = '记录不存在'
        break
      case 'P2003':
        message = '外键约束失败'
        break
      default:
        message = '数据库操作失败'
    }
  } else if (error.name === 'PrismaClientValidationError') {
    statusCode = 400
    code = 'VALIDATION_ERROR'
    message = '请求数据格式错误'
  } else if (error.code === 'ENOENT') {
    statusCode = 404
    code = 'FILE_NOT_FOUND'
    message = '文件不存在'
  } else if (error.code === 'EACCES') {
    statusCode = 403
    code = 'FILE_PERMISSION_DENIED'
    message = '文件访问权限不足'
  } else if (error.code === 'ENOSPC') {
    statusCode = 507
    code = 'INSUFFICIENT_STORAGE'
    message = '存储空间不足'
  } else if (error.message?.includes('JSON')) {
    statusCode = 400
    code = 'INVALID_JSON'
    message = 'JSON格式错误'
  }

  // 记录错误日志
  await logger.error(
    `${context || 'API'} Error: ${message}`,
    error,
    {
      statusCode,
      code,
      details,
      stack: error.stack
    },
    {
      requestId: requestInfo.requestId,
      ip: requestInfo.ip,
      userAgent: requestInfo.userAgent
    }
  )

  // 返回错误响应
  const errorResponse = {
    success: false,
    error: message,
    code,
    requestId: requestInfo.requestId,
    ...(process.env.NODE_ENV === 'development' && {
      details,
      stack: error.stack
    })
  }

  return NextResponse.json(errorResponse, { status: statusCode })
}

// API路由错误处理包装器
export function withErrorHandler(
  handler: (request: NextRequest, context?: any) => Promise<NextResponse>
) {
  return async (request: NextRequest, context?: any): Promise<NextResponse> => {
    const startTime = Date.now()
    const requestInfo = extractRequestInfo(request)

    try {
      // 添加请求ID到请求头
      request.headers.set('x-request-id', requestInfo.requestId)

      // 记录请求日志
      await logger.apiRequest(
        requestInfo.method,
        requestInfo.url,
        {
          requestId: requestInfo.requestId,
          ip: requestInfo.ip,
          userAgent: requestInfo.userAgent,
          query: Object.fromEntries(new URL(requestInfo.url).searchParams)
        }
      )

      const response = await handler(request, context)
      const duration = Date.now() - startTime

      // 记录响应日志
      await logger.apiResponse(
        requestInfo.method,
        requestInfo.url,
        response.status,
        duration,
        {
          requestId: requestInfo.requestId,
          ip: requestInfo.ip
        }
      )

      return response

    } catch (error: any) {
      const duration = Date.now() - startTime
      
      // 记录失败响应日志
      await logger.apiResponse(
        requestInfo.method,
        requestInfo.url,
        error instanceof AppError ? error.statusCode : 500,
        duration,
        {
          requestId: requestInfo.requestId,
          ip: requestInfo.ip,
          error: error.message
        }
      )

      return handleAPIError(error, request, `${requestInfo.method} ${requestInfo.url}`)
    }
  }
}

// Fish Audio API 错误处理
export function handleFishAudioError(error: any, context?: string): AppError {
  if (error.response) {
    const status = error.response.status
    const data = error.response.data

    if (status === 401) {
      return new UnauthorizedError('Fish Audio API Key无效或已过期')
    } else if (status === 403) {
      return new ForbiddenError('Fish Audio API权限不足')
    } else if (status === 404) {
      return new NotFoundError('Fish Audio资源')
    } else if (status === 429) {
      return new RateLimitError('Fish Audio API调用频率超限')
    } else if (status >= 500) {
      return new ExternalAPIError('Fish Audio服务暂时不可用', 'Fish Audio', data)
    } else {
      return new ExternalAPIError(
        data?.message || `Fish Audio API错误: ${status}`,
        'Fish Audio',
        data
      )
    }
  } else if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    return new ExternalAPIError('无法连接到Fish Audio服务', 'Fish Audio')
  } else if (error.code === 'ETIMEDOUT') {
    return new ExternalAPIError('Fish Audio API请求超时', 'Fish Audio')
  } else {
    return new ExternalAPIError(
      error.message || 'Fish Audio API未知错误',
      'Fish Audio'
    )
  }
}

// 验证工具函数
export function validateRequired(value: any, fieldName: string): void {
  if (value === undefined || value === null || value === '') {
    throw new ValidationError(`${fieldName}不能为空`)
  }
}

export function validateString(value: any, fieldName: string, options?: {
  minLength?: number
  maxLength?: number
  pattern?: RegExp
}): void {
  validateRequired(value, fieldName)
  
  if (typeof value !== 'string') {
    throw new ValidationError(`${fieldName}必须是字符串`)
  }

  if (options?.minLength && value.length < options.minLength) {
    throw new ValidationError(`${fieldName}长度不能少于${options.minLength}个字符`)
  }

  if (options?.maxLength && value.length > options.maxLength) {
    throw new ValidationError(`${fieldName}长度不能超过${options.maxLength}个字符`)
  }

  if (options?.pattern && !options.pattern.test(value)) {
    throw new ValidationError(`${fieldName}格式不正确`)
  }
}

export function validateNumber(value: any, fieldName: string, options?: {
  min?: number
  max?: number
  integer?: boolean
}): void {
  validateRequired(value, fieldName)
  
  const numValue = Number(value)
  
  if (isNaN(numValue)) {
    throw new ValidationError(`${fieldName}必须是有效数字`)
  }

  if (options?.integer && !Number.isInteger(numValue)) {
    throw new ValidationError(`${fieldName}必须是整数`)
  }

  if (options?.min !== undefined && numValue < options.min) {
    throw new ValidationError(`${fieldName}不能小于${options.min}`)
  }

  if (options?.max !== undefined && numValue > options.max) {
    throw new ValidationError(`${fieldName}不能大于${options.max}`)
  }
}

export function validateEnum(value: any, fieldName: string, allowedValues: string[]): void {
  validateRequired(value, fieldName)
  
  if (!allowedValues.includes(value)) {
    throw new ValidationError(`${fieldName}必须是以下值之一: ${allowedValues.join(', ')}`)
  }
}