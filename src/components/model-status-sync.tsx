"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, CheckCircle, AlertCircle, Clock } from "lucide-react";

interface ModelStatusSyncProps {
  modelId?: string;
  onStatusUpdate?: (status: string) => void;
}

export function ModelStatusSync({ modelId, onStatusUpdate }: ModelStatusSyncProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [message, setMessage] = useState<string>("");
  const [messageType, setMessageType] = useState<"success" | "error" | "info">("info");

  const syncStatus = async (singleModel?: string) => {
    setIsLoading(true);
    setMessage("");
    
    try {
      let response: Response;
      
      if (singleModel) {
        // 同步单个模型
        response = await fetch("/api/models/sync-status", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ modelId: singleModel }),
        });
      } else {
        // 批量同步所有模型
        response = await fetch("/api/models/sync-status", {
          method: "GET",
        });
      }

      const data = await response.json();
      
      if (data.success) {
        setMessageType("success");
        
        if (singleModel) {
          // 单个模型同步
          setMessage(data.data.message);
          if (data.data.updated && onStatusUpdate) {
            onStatusUpdate(data.data.status);
          }
        } else {
          // 批量同步
          setMessage(`${data.data.message}，共更新 ${data.data.updated} 个模型`);
        }
        
        setLastSync(new Date());
      } else {
        setMessageType("error");
        setMessage(data.message || data.error);
      }
    } catch (error: any) {
      setMessageType("error");
      setMessage("同步失败: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const getMessageIcon = () => {
    switch (messageType) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "error":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-4">
        <Button
          onClick={() => syncStatus(modelId)}
          disabled={isLoading}
          variant="outline"
          size="sm"
          className="flex items-center space-x-2"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>
            {isLoading 
              ? '同步中...' 
              : modelId 
                ? '刷新状态' 
                : '批量刷新状态'
            }
          </span>
        </Button>
        
        {!modelId && (
          <Button
            onClick={() => syncStatus()}
            disabled={isLoading}
            variant="ghost"
            size="sm"
            className="text-blue-600 hover:text-blue-800"
          >
            同步所有处理中的模型
          </Button>
        )}
      </div>

      {message && (
        <div className={`flex items-center space-x-2 text-sm p-3 rounded-lg border ${
          messageType === "success" 
            ? "bg-green-50 border-green-200 text-green-800"
            : messageType === "error"
            ? "bg-red-50 border-red-200 text-red-800" 
            : "bg-blue-50 border-blue-200 text-blue-800"
        }`}>
          {getMessageIcon()}
          <span>{message}</span>
        </div>
      )}

      {lastSync && (
        <p className="text-xs text-gray-500">
          最后同步时间: {lastSync.toLocaleString('zh-CN')}
        </p>
      )}
    </div>
  );
}