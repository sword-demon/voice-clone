"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Plus,
  ListMusic,
  RefreshCw,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
} from "lucide-react";
import { LoadingState } from "@/components/loading-state";
import { ErrorState } from "@/components/error-state";
import { ModelStatusSync } from "@/components/model-status-sync";

interface Model {
  id: string;
  name: string;
  description?: string;
  fishAudioId?: string;
  status: "pending" | "processing" | "completed" | "failed";
  type: string;
  visibility: string;
  trainMode: string;
  enhanceAudioQuality: boolean;
  language?: string;
  tags: string[];
  voiceFilesCount: number;
  ttsRequestsCount: number;
  createdAt: string;
  updatedAt: string;
}

export default function ModelsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadModels = async () => {
    try {
      setError(null);
      const response = await fetch("/api/models");

      if (response.ok) {
        const data = await response.json();
        console.log("API响应数据:", data);
        setModels(data.data?.models || data.models || []);
      } else {
        const errorData = await response.json();
        setError(errorData.error || "加载模型列表失败");
      }
    } catch (error) {
      console.error("Load models error:", error);
      setError("网络错误，请检查连接后重试");
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadModels();
    setRefreshing(false);
  };

  useEffect(() => {
    const init = async () => {
      await loadModels();
      setIsLoading(false);
    };

    init();

    // 设置定时刷新，每30秒检查一次模型状态
    const interval = setInterval(loadModels, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (status: Model["status"]) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />;
      case "processing":
        return <Loader2 className="h-4 w-4 animate-spin" />;
      case "completed":
        return <CheckCircle className="h-4 w-4" />;
      case "failed":
        return <XCircle className="h-4 w-4" />;
    }
  };

  const getStatusText = (status: Model["status"]) => {
    switch (status) {
      case "pending":
        return "等待中";
      case "processing":
        return "训练中";
      case "completed":
        return "已完成";
      case "failed":
        return "失败";
    }
  };

  const getStatusDescription = (status: Model["status"]) => {
    switch (status) {
      case "pending":
        return "模型正在队列中等待处理";
      case "processing":
        return "模型正在训练中，请耐心等待";
      case "completed":
        return "模型训练完成，可以用于语音合成";
      case "failed":
        return "模型训练失败，请重新创建";
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("zh-CN");
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ListMusic className="h-8 w-8" />
            <div>
              <h1 className="text-3xl font-bold">模型管理</h1>
              <p className="text-muted-foreground">管理您的声音模型</p>
            </div>
          </div>
        </div>

        <LoadingState message="正在加载模型列表..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ListMusic className="h-8 w-8" />
            <div>
              <h1 className="text-3xl font-bold">模型管理</h1>
              <p className="text-muted-foreground">管理您的声音模型</p>
            </div>
          </div>
        </div>

        <ErrorState
          title="加载失败"
          message={error}
          onRetry={handleRefresh}
          retryLabel="重新加载"
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="p-2 rounded-lg bg-primary/10">
            <ListMusic className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">模型管理</h1>
            <p className="text-muted-foreground mt-1">
              创建和管理您的专属声音模型
            </p>
          </div>
        </div>

        <div className="flex space-x-3">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`}
            />
            刷新
          </Button>
          <Button asChild>
            <Link href="/models/create">
              <Plus className="h-4 w-4 mr-2" />
              创建模型
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="card-minimal">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">
                  总模型数
                </p>
                <p className="text-2xl font-bold">{models.length}</p>
              </div>
              <ListMusic className="h-6 w-6 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card className="card-minimal">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">
                  已完成
                </p>
                <p className="text-2xl font-bold text-green-600">
                  {models.filter((m) => m.status === "completed").length}
                </p>
              </div>
              <CheckCircle className="h-6 w-6 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="card-minimal">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">
                  训练中
                </p>
                <p className="text-2xl font-bold text-amber-600">
                  {
                    models.filter(
                      (m) => m.status === "processing" || m.status === "pending"
                    ).length
                  }
                </p>
              </div>
              <Loader2 className="h-6 w-6 text-amber-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="card-minimal">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">
                  失败
                </p>
                <p className="text-2xl font-bold text-red-600">
                  {models.filter((m) => m.status === "failed").length}
                </p>
              </div>
              <XCircle className="h-6 w-6 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Models Grid */}
      {models.length === 0 ? (
        <Card className="card-minimal">
          <CardContent className="pt-12 pb-12">
            <div className="text-center space-y-6">
              <div className="mx-auto w-20 h-20 bg-muted rounded-full flex items-center justify-center">
                <ListMusic className="h-10 w-10 text-muted-foreground" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-semibold">还没有模型</h3>
                <p className="text-muted-foreground max-w-md mx-auto leading-relaxed">
                  创建您的第一个声音模型，体验 AI 语音克隆的神奇魅力
                </p>
              </div>
              <Button asChild size="lg">
                <Link href="/models/create">
                  <Plus className="h-4 w-4 mr-2" />
                  创建第一个模型
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {models.map((model) => (
            <Card
              key={model.id}
              className="group card-minimal hover:-translate-y-1 transition-all duration-200 relative"
            >
              {/* Status Badge */}
              <div
                className={`absolute top-4 right-4 px-2 py-1 rounded-md text-xs font-medium flex items-center space-x-1 ${
                  model.status === "completed"
                    ? "status-success"
                    : model.status === "processing"
                    ? "status-info"
                    : model.status === "pending"
                    ? "status-warning"
                    : "status-error"
                }`}
              >
                {getStatusIcon(model.status)}
                <span>{getStatusText(model.status)}</span>
              </div>

              <CardHeader className="pb-4">
                <div className="space-y-3">
                  <CardTitle className="text-lg pr-20 leading-tight">
                    {model.name}
                  </CardTitle>
                  {model.description && (
                    <CardDescription className="leading-relaxed">
                      {model.description}
                    </CardDescription>
                  )}
                </div>
              </CardHeader>

              <CardContent>
                <div className="space-y-4">
                  <div
                    className={`p-3 rounded-md text-sm border ${
                      model.status === "completed"
                        ? "status-success"
                        : model.status === "processing"
                        ? "status-info"
                        : model.status === "pending"
                        ? "status-warning"
                        : "status-error"
                    }`}
                  >
                    {getStatusDescription(model.status)}
                  </div>

                  <div className="text-xs text-muted-foreground space-y-1 bg-muted/50 p-3 rounded-md">
                    <p className="flex justify-between">
                      <span>创建时间:</span>
                      <span>{formatDate(model.createdAt)}</span>
                    </p>
                    {model.updatedAt !== model.createdAt && (
                      <p className="flex justify-between">
                        <span>更新时间:</span>
                        <span>{formatDate(model.updatedAt)}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex space-x-2 pt-2">
                    {model.status === "completed" && (
                      <Button asChild size="sm" className="flex-1">
                        <Link href={`/tts?model=${model.id}`}>使用模型</Link>
                      </Button>
                    )}

                    {model.status === "failed" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 text-destructive border-destructive/20 hover:bg-destructive/10"
                      >
                        重新创建
                      </Button>
                    )}

                    {model.status === "processing" && (
                      <Button disabled size="sm" className="flex-1">
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        训练中...
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Training Tips */}
      {models.some(
        (m) => m.status === "processing" || m.status === "pending"
      ) && (
        <Card className="card-minimal bg-muted/30">
          <CardContent className="p-6">
            <div className="flex items-start space-x-4">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Loader2 className="h-5 w-5 text-primary animate-spin" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold mb-2">模型正在训练中</h4>
                <p className="text-muted-foreground leading-relaxed">
                  您的声音模型正在使用先进的 AI 技术进行训练，通常需要 3-10
                  分钟完成。
                  页面会自动更新训练状态，您也可以手动刷新查看最新进度。
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
