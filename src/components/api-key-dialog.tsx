"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Settings,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  Loader2,
} from "lucide-react";

interface ApiKeyDialogProps {
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}

export function ApiKeyDialog({ trigger, onSuccess }: ApiKeyDialogProps) {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);

  const validateAndSaveApiKey = async () => {
    if (!apiKey.trim()) {
      return;
    }

    setIsLoading(true);
    setIsValid(null);

    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ apiKey: apiKey.trim() }),
      });

      if (response.ok) {
        const data = await response.json();
        setIsValid(data.valid);

        if (data.valid) {
          // 调用成功回调
          if (onSuccess) {
            onSuccess();
          }

          // 延迟关闭弹窗以显示成功状态
          setTimeout(() => {
            setOpen(false);
            setApiKey("");
            setIsValid(null);
          }, 1500);
        }
      } else {
        setIsValid(false);
      }
    } catch (error) {
      console.error("API Key validation error:", error);
      setIsValid(false);
    } finally {
      setIsLoading(false);
    }
  };

  const getValidationIcon = () => {
    if (isLoading) return <Loader2 className="h-4 w-4 animate-spin" />;
    if (isValid === true)
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    if (isValid === false) return <XCircle className="h-4 w-4 text-red-500" />;
    return null;
  };

  const getValidationMessage = () => {
    if (isLoading) return "API Key 验证中...";
    if (isValid === true) return "API Key 验证成功！";
    if (isValid === false) return "API Key 无效，请检查后重试";
    return "";
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="flex items-center space-x-2">
            <Settings className="h-4 w-4" />
            <span>API 设置</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Settings className="h-5 w-5" />
            <span>API Key 设置</span>
          </DialogTitle>
          <DialogDescription>
            配置您的 Fish Audio API Key 以开始使用声音克隆服务。您可以在 Fish
            Audio 官网获取 API Key。
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="apiKey">Fish Audio API Key</Label>
            <div className="relative">
              <Input
                id="apiKey"
                type={showKey ? "text" : "password"}
                placeholder="请输入您的 Fish Audio API Key"
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setIsValid(null); // 重置验证状态
                }}
                className="pr-20"
                disabled={isLoading}
              />
              <div className="absolute inset-y-0 right-0 flex items-center space-x-1 pr-3">
                {getValidationIcon()}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-auto p-1"
                  onClick={() => setShowKey(!showKey)}
                  disabled={isLoading}
                >
                  {showKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            {getValidationMessage() && (
              <p
                className={`text-sm ${
                  isValid === true
                    ? "text-green-600"
                    : isValid === false
                    ? "text-red-600"
                    : "text-muted-foreground"
                }`}
              >
                {getValidationMessage()}
              </p>
            )}
          </div>

          <div className="text-sm text-muted-foreground space-y-1">
            <p>获取 API Key 步骤：</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>访问 Fish Audio 官网</li>
              <li>注册或登录您的账户</li>
              <li>在控制台中获取您的 API Key</li>
              <li>将 API Key 粘贴到上方输入框中</li>
            </ol>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isLoading}
          >
            取消
          </Button>
          <Button
            onClick={validateAndSaveApiKey}
            disabled={!apiKey.trim() || isLoading || isValid === true}
          >
            {isLoading
              ? "验证中..."
              : isValid === true
              ? "已保存"
              : "验证并保存"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
