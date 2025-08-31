"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApiKeyDialog } from "@/components/api-key-dialog";
import { Button } from "@/components/ui/button";
import { Settings, Key, CheckCircle, XCircle, RefreshCw } from "lucide-react";

interface ApiStatus {
  hasKey: boolean;
  isValid: boolean | null;
  lastChecked?: string;
}

export default function SettingsPage() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>({
    hasKey: false,
    isValid: null,
  });
  const [isLoading, setIsLoading] = useState(false);

  // 检查API状态
  const checkApiStatus = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/settings");
      if (response.ok) {
        const data = await response.json();
        setApiStatus({
          hasKey: data.hasKey,
          isValid: data.isValid,
          lastChecked: new Date().toLocaleString("zh-CN"),
        });
      }
    } catch (error) {
      console.error("Failed to check API status:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkApiStatus();
  }, []);

  const getStatusBadge = () => {
    if (!apiStatus.hasKey) {
      return (
        <div className="flex items-center space-x-2 text-gray-500">
          <XCircle className="h-4 w-4" />
          <span>未配置</span>
        </div>
      );
    }

    if (apiStatus.isValid === true) {
      return (
        <div className="flex items-center space-x-2 text-green-600">
          <CheckCircle className="h-4 w-4" />
          <span>已配置且有效</span>
        </div>
      );
    }

    if (apiStatus.isValid === false) {
      return (
        <div className="flex items-center space-x-2 text-red-600">
          <XCircle className="h-4 w-4" />
          <span>配置无效</span>
        </div>
      );
    }

    return (
      <div className="flex items-center space-x-2 text-yellow-600">
        <RefreshCw className="h-4 w-4" />
        <span>验证中...</span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <Settings className="h-8 w-8" />
        <div>
          <h1 className="text-3xl font-bold">设置</h1>
          <p className="text-muted-foreground">管理您的 API 配置和系统设置</p>
        </div>
      </div>

      {/* API Key 设置 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Key className="h-5 w-5" />
            <span>Fish Audio API Key</span>
          </CardTitle>
          <CardDescription>
            配置您的 Fish Audio API Key 以启用声音克隆和文本转语音功能
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">状态</p>
              {getStatusBadge()}
              {apiStatus.lastChecked && (
                <p className="text-xs text-muted-foreground">
                  最后检查: {apiStatus.lastChecked}
                </p>
              )}
            </div>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={checkApiStatus}
                disabled={isLoading}
              >
                <RefreshCw
                  className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`}
                />
                刷新状态
              </Button>
              <ApiKeyDialog
                trigger={
                  <Button size="sm">
                    {apiStatus.hasKey ? "更新 API Key" : "配置 API Key"}
                  </Button>
                }
                onSuccess={checkApiStatus}
              />
            </div>
          </div>

          {!apiStatus.hasKey && (
            <div className="p-4 border border-blue-200 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                💡 您需要配置 Fish Audio API Key 才能开始使用声音克隆服务。
                点击上方的&quot;配置 API Key&quot;按钮开始设置。
              </p>
            </div>
          )}

          {apiStatus.hasKey && apiStatus.isValid === false && (
            <div className="p-4 border border-red-200 bg-red-50 rounded-lg">
              <p className="text-sm text-red-800">
                ⚠️ 当前 API Key 无效或已过期，请更新您的 API Key。
              </p>
            </div>
          )}

          {apiStatus.hasKey && apiStatus.isValid === true && (
            <div className="p-4 border border-green-200 bg-green-50 rounded-lg">
              <p className="text-sm text-green-800">
                ✅ API Key 配置正确，您可以开始使用所有功能了！
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 使用说明 */}
      <Card>
        <CardHeader>
          <CardTitle>使用说明</CardTitle>
          <CardDescription>了解如何使用声音克隆服务</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <h4 className="font-medium">快速开始</h4>
            <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
              <li>首先配置您的 Fish Audio API Key</li>
              <li>前往&quot;模型管理&quot;页面上传音频文件创建声音模型</li>
              <li>等待模型训练完成（通常需要几分钟）</li>
              <li>在&quot;文本转语音&quot;页面使用训练好的模型生成语音</li>
            </ol>
          </div>

          <div className="space-y-2">
            <h4 className="font-medium">注意事项</h4>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>上传的音频文件建议时长为 10-30 秒，质量越高效果越好</li>
              <li>支持的音频格式：MP3、WAV、M4A、FLAC 等</li>
              <li>模型训练可能需要几分钟时间，请耐心等待</li>
              <li>每个 API Key 有使用限制，请合理使用</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
