"use client"

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Upload, File, X, Music, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FileUploadProps {
  onFileSelect: (file: File) => void
  onFileRemove: () => void
  selectedFile?: File | null
  accept?: string
  maxSize?: number // in MB
  className?: string
}

export function FileUpload({
  onFileSelect,
  onFileRemove,
  selectedFile,
  accept = '.mp3,.wav,.m4a,.flac,.aac,.ogg',
  maxSize = 50, // 50MB
  className
}: FileUploadProps) {
  const [error, setError] = useState<string | null>(null)

  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: any[]) => {
    setError(null)
    
    if (rejectedFiles.length > 0) {
      const rejection = rejectedFiles[0]
      if (rejection.errors[0]?.code === 'file-too-large') {
        setError(`文件大小超过 ${maxSize}MB 限制`)
      } else if (rejection.errors[0]?.code === 'file-invalid-type') {
        setError('不支持的文件格式，请上传音频文件')
      } else {
        setError('文件上传失败，请重试')
      }
      return
    }

    if (acceptedFiles.length > 0) {
      onFileSelect(acceptedFiles[0])
    }
  }, [onFileSelect, maxSize])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': accept.split(',')
    },
    maxSize: maxSize * 1024 * 1024,
    multiple: false
  })

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getFileDuration = (file: File): Promise<number> => {
    return new Promise((resolve) => {
      const audio = new Audio()
      audio.onloadedmetadata = () => {
        resolve(audio.duration)
      }
      audio.onerror = () => {
        resolve(0)
      }
      audio.src = URL.createObjectURL(file)
    })
  }

  if (selectedFile) {
    return (
      <Card className={cn("p-4", className)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Music className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{selectedFile.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onFileRemove}
            className="text-destructive hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <div className={className}>
      <Card
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed cursor-pointer transition-colors",
          isDragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25",
          error && "border-destructive bg-destructive/5"
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className={cn(
            "p-4 rounded-full mb-4",
            isDragActive ? "bg-primary/10" : "bg-muted/10",
            error && "bg-destructive/10"
          )}>
            {error ? (
              <AlertCircle className="h-8 w-8 text-destructive" />
            ) : (
              <Upload className={cn(
                "h-8 w-8",
                isDragActive ? "text-primary" : "text-muted-foreground"
              )} />
            )}
          </div>
          
          {error ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-destructive">上传失败</p>
              <p className="text-xs text-destructive">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setError(null)}
                className="mt-2"
              >
                重新选择
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-medium">
                {isDragActive ? "拖放文件到这里" : "点击或拖拽上传音频文件"}
              </p>
              <p className="text-xs text-muted-foreground">
                支持 MP3, WAV, M4A, FLAC 等格式，最大 {maxSize}MB
              </p>
              <p className="text-xs text-muted-foreground">
                建议上传 10-30 秒的高质量音频以获得最佳效果
              </p>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}