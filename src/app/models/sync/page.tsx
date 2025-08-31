"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, CheckCircle, AlertTriangle, Clock, ExternalLink } from "lucide-react";

interface ModelSyncResult {
  id: string;
  name: string;
  oldStatus: string;
  newStatus: string;
  fishState: string;
}

interface SyncResponse {
  success: boolean;
  data: {
    total: number;
    updated: number;
    results: ModelSyncResult[];
    message: string;
  };
  error?: string;
  message?: string;
}

export default function ModelSyncPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResponse | null>(null);
  const [lastSync, setLastSync] = useState<Date | null>(null);

  const handleSync = async () => {
    setIsLoading(true);
    setSyncResult(null);
    
    try {
      const response = await fetch("/api/models/sync-status", {
        method: "GET",
      });

      const data = await response.json();
      setSyncResult(data);
      setLastSync(new Date());
    } catch (error: any) {
      setSyncResult({
        success: false,
        data: { total: 0, updated: 0, results: [], message: "同步失败" },
        error: error.message
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string, fishState?: string) => {
    const displayText = fishState ? `${status} (Fish: ${fishState})` : status;
    
    switch (status) {
      case 'completed':
        return <Badge variant="default" className="bg-green-500 hover:bg-green-600">{displayText}</Badge>;
      case 'processing':
        return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-600">{displayText}</Badge>;
      case 'failed':
        return <Badge variant="destructive">{displayText}</Badge>;
      default:
        return <Badge variant="outline">{displayText}</Badge>;
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">模型状态同步</h1>
        <p className="text-muted-foreground">
          同步 Fish Audio API 的真实模型训练状态到本地数据库
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <RefreshCw className="h-5 w-5" />
            <span>同步操作</span>
          </CardTitle>
          <CardDescription>
            点击按钮从 Fish Audio API 获取所有模型的最新状态，并更新本地数据库
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-4">
            <Button
              onClick={handleSync}
              disabled={isLoading}
              className="flex items-center space-x-2"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? '同步中...' : '立即同步所有模型状态'}</span>
            </Button>
            
            <Button
              variant="outline"
              onClick={() => window.open('https://fish.audio', '_blank')}
              className="flex items-center space-x-2"
            >
              <ExternalLink className="h-4 w-4" />
              <span>打开 Fish Audio 官网</span>
            </Button>
          </div>

          {lastSync && (
            <p className="text-sm text-muted-foreground">
              最后同步时间: {lastSync.toLocaleString('zh-CN')}
            </p>
          )}
        </CardContent>
      </Card>

      {syncResult && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              {syncResult.success ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-red-500" />
              )}
              <span>同步结果</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className={`p-4 rounded-lg ${
              syncResult.success 
                ? 'bg-green-50 border border-green-200 text-green-800'
                : 'bg-red-50 border border-red-200 text-red-800'
            }`}>
              <p className="font-medium">
                {syncResult.success 
                  ? '✅ 同步成功！'
                  : '❌ 同步失败'
                }
              </p>
              <p className="text-sm mt-1">
                {syncResult.success 
                  ? `扫描了 ${syncResult.data.total} 个模型，更新了 ${syncResult.data.updated} 个模型状态`
                  : syncResult.error || syncResult.message || '未知错误'
                }
              </p>
            </div>

            {syncResult.success && syncResult.data.results.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-lg font-semibold">更新详情</h3>
                <div className="grid gap-3">
                  {syncResult.data.results.map((result) => (
                    <div key={result.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="space-y-1">
                        <p className="font-medium">{result.name}</p>
                        <p className="text-sm text-muted-foreground">ID: {result.id.slice(0, 8)}...</p>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="text-sm text-muted-foreground">
                          {getStatusBadge(result.oldStatus)} 
                          <span className="mx-2">→</span>
                          {getStatusBadge(result.newStatus, result.fishState)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {syncResult.success && syncResult.data.updated === 0 && (
              <div className="flex items-center space-x-2 p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-800">
                <Clock className="h-4 w-4" />
                <span className="text-sm">所有模型状态都是最新的，无需更新</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>状态说明</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <h4 className="font-medium">Fish Audio 状态</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• <code>created</code> - 刚创建，准备训练</li>
                <li>• <code>training</code> - 训练进行中</li>
                <li>• <code>trained</code> - 训练完成 ✅</li>
                <li>• <code>failed</code> - 训练失败 ❌</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">本地状态</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• <code>pending</code> - 待处理</li>
                <li>• <code>processing</code> - 处理中</li>
                <li>• <code>completed</code> - 已完成</li>
                <li>• <code>failed</code> - 失败</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}