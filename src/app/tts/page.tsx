"use client"

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Mic2, Loader2, AlertCircle, Volume2, RefreshCw } from 'lucide-react'
import { AudioPlayer } from '@/components/audio-player'
import { InlineError } from '@/components/error-state'

interface Model {
  id: string
  name: string
  description?: string
  fishAudioId?: string
  status: 'pending' | 'training' | 'completed' | 'failed'
}

interface TTSResult {
  audioUrl: string
  downloadUrl: string
}

function TTSPageContent() {
  const searchParams = useSearchParams()
  const preselectedModel = searchParams.get('model')
  
  const [models, setModels] = useState<Model[]>([])
  const [selectedModel, setSelectedModel] = useState<string>(preselectedModel || '')
  const [text, setText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<TTSResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadingModels, setLoadingModels] = useState(true)

  // 加载可用的模型列表
  const loadModels = async () => {
    try {
      setLoadingModels(true)
      const response = await fetch('/api/models')
      
      if (response.ok) {
        const data = await response.json()
        const completedModels = data.data.models.filter((model: Model) => model.status === 'completed')
        setModels(completedModels)
        
        // 如果URL中有预选择的模型，验证是否存在且可用
        if (preselectedModel) {
          const modelExists = completedModels.some((model: Model) => model.id === preselectedModel)
          if (modelExists) {
            setSelectedModel(preselectedModel)
          }
        }
      } else {
        console.error('Failed to load models')
      }
    } catch (error) {
      console.error('Load models error:', error)
    } finally {
      setLoadingModels(false)
    }
  }

  useEffect(() => {
    loadModels()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const validateForm = () => {
    if (!selectedModel) {
      setError('请选择一个声音模型')
      return false
    }
    if (!text.trim()) {
      setError('请输入要转换的文本')
      return false
    }
    if (text.trim().length > 1000) {
      setError('文本长度不能超过1000字符')
      return false
    }
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setIsLoading(true)
    setError(null)
    setResult(null)

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          modelId: selectedModel,
          text: text.trim(),
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setResult({
          audioUrl: data.audioUrl,
          downloadUrl: data.downloadUrl
        })
      } else {
        const errorData = await response.json()
        setError(errorData.error || '语音生成失败，请重试')
      }
    } catch (error) {
      console.error('TTS generation error:', error)
      setError('网络错误，请检查连接后重试')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAudioError = (errorMessage: string) => {
    setError(errorMessage)
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="p-2 rounded-lg bg-primary/10">
            <Mic2 className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">
              文本转语音
            </h1>
            <p className="text-muted-foreground mt-1">
              将您的文字转换为自然流畅的语音
            </p>
          </div>
        </div>

        {selectedModel && (
          <div className="flex items-center space-x-2 px-3 py-2 bg-muted/50 rounded-lg border">
            <div className="w-2 h-2 bg-primary rounded-full" />
            <span className="text-sm font-medium">
              已选择: {models.find(m => m.id === selectedModel)?.name}
            </span>
          </div>
        )}
      </div>

      <div className="max-w-4xl space-y-8">
        {/* Main Form */}
        <Card className="card-minimal">
          <CardHeader>
            <CardTitle className="text-xl">语音生成器</CardTitle>
            <CardDescription>
              选择您的专属声音模型，输入文本内容即可生成自然语音
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Model Selection */}
              <div className="space-y-3">
                <Label htmlFor="model" className="text-sm font-medium">
                  选择声音模型
                </Label>
                <div className="flex space-x-3">
                  <Select 
                    value={selectedModel} 
                    onValueChange={setSelectedModel}
                    disabled={loadingModels || isLoading}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue 
                        placeholder={
                          loadingModels 
                            ? "加载模型中..." 
                            : models.length === 0 
                            ? "暂无可用模型" 
                            : "请选择声音模型"
                        } 
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {models.map((model) => (
                        <SelectItem key={model.id} value={model.id}>
                          <div className="flex flex-col space-y-1">
                            <span className="font-medium">{model.name}</span>
                            {model.description && (
                              <span className="text-xs text-muted-foreground">
                                {model.description}
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={loadModels}
                    disabled={loadingModels}
                  >
                    <RefreshCw className={`h-4 w-4 ${loadingModels ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
                
                {models.length === 0 && !loadingModels && (
                  <div className="p-4 status-warning rounded-lg border">
                    <div className="flex items-start space-x-3">
                      <AlertCircle className="h-5 w-5 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">
                          还没有可用的声音模型
                        </p>
                        <p className="text-sm mt-1">
                          请先前往 <a href="/models" className="font-semibold underline hover:no-underline">模型管理</a> 页面创建并训练您的专属声音模型。
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Text Input */}
              <div className="space-y-3">
                <Label htmlFor="text" className="text-sm font-medium">
                  输入文本内容
                </Label>
                <div className="relative">
                  <Textarea
                    id="text"
                    placeholder="在这里输入您想要转换为语音的文本内容...

例如：
• 欢迎使用我们的语音合成服务！
• 今天天气真不错，适合出门走走。
• 科技改变生活，AI让声音更美好。"
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value)
                      setError(null)
                    }}
                    disabled={isLoading}
                    rows={8}
                    className="resize-none"
                  />
                  <div className="absolute bottom-3 right-3">
                    <div className={`px-2 py-1 rounded-md text-xs font-medium ${
                      text.length > 1000 
                        ? 'status-error' 
                        : text.length > 800
                        ? 'status-warning'
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      {text.length}/1000
                    </div>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  建议输入完整的句子或段落以获得更自然的语音效果
                </p>
              </div>

              {/* Error Display */}
              {error && (
                <div className="p-4 status-error rounded-lg border">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="h-4 w-4" />
                    <p className="text-sm">{error}</p>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={isLoading || !selectedModel || !text.trim() || text.length > 1000}
                className="w-full"
                size="lg"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    正在生成语音...
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4 mr-2" />
                    开始生成语音
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Result */}
        {result && (
          <div className="space-y-6">
            <Card className="card-minimal status-success">
              <CardHeader>
                <CardTitle className="text-lg">生成完成</CardTitle>
                <CardDescription>
                  您的专属语音已成功生成，点击播放试听效果
                </CardDescription>
              </CardHeader>
            </Card>
            
            <AudioPlayer
              audioUrl={result.audioUrl}
              downloadUrl={result.downloadUrl}
              title="生成的语音"
              onError={handleAudioError}
            />
          </div>
        )}

        {/* Tips */}
        <Card className="card-minimal bg-muted/30">
          <CardContent className="p-6">
            <div className="flex items-start space-x-4">
              <div className="p-2 bg-primary/10 rounded-lg">
                <AlertCircle className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold mb-3">
                  获得最佳语音效果的小贴士
                </h4>
                <div className="grid md:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start space-x-2">
                      <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2" />
                      <span className="text-sm text-muted-foreground">
                        输入完整句子，避免单独词语
                      </span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2" />
                      <span className="text-sm text-muted-foreground">
                        合理使用标点控制语调停顿
                      </span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2" />
                      <span className="text-sm text-muted-foreground">
                        文本内容越自然语音越流畅
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-start space-x-2">
                      <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2" />
                      <span className="text-sm text-muted-foreground">
                        减少专业术语和特殊缩写
                      </span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2" />
                      <span className="text-sm text-muted-foreground">
                        单次生成建议在500字以内
                      </span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2" />
                      <span className="text-sm text-muted-foreground">
                        可多次生成后拼接长文本
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function TTSPage() {
  return (
    <Suspense fallback={<div>加载中...</div>}>
      <TTSPageContent />
    </Suspense>
  )
}