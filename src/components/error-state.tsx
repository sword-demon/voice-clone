import { AlertTriangle, RefreshCw, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
  retryLabel?: string
  className?: string
  variant?: 'card' | 'inline'
}

export function ErrorState({ 
  title = "出错了",
  message,
  onRetry,
  retryLabel = "重试",
  className,
  variant = 'card'
}: ErrorStateProps) {
  const content = (
    <div className="text-center space-y-4">
      <div className="flex justify-center">
        <div className="p-3 bg-red-100 rounded-full">
          <XCircle className="h-8 w-8 text-red-600" />
        </div>
      </div>
      <div className="space-y-2">
        <h3 className="font-medium text-red-900">{title}</h3>
        <p className="text-sm text-red-800">{message}</p>
      </div>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          {retryLabel}
        </Button>
      )}
    </div>
  )

  if (variant === 'inline') {
    return (
      <div className={cn("py-8", className)}>
        {content}
      </div>
    )
  }

  return (
    <Card className={cn("border-red-200 bg-red-50", className)}>
      <CardContent className="pt-6">
        {content}
      </CardContent>
    </Card>
  )
}

interface InlineErrorProps {
  message: string
  className?: string
}

export function InlineError({ message, className }: InlineErrorProps) {
  return (
    <div className={cn("flex items-center space-x-2 text-sm text-destructive bg-destructive/5 p-3 rounded-lg", className)}>
      <AlertTriangle className="h-4 w-4 flex-shrink-0" />
      <span>{message}</span>
    </div>
  )
}