"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FileUpload } from "@/components/file-upload";
import { Loader2, Upload, ArrowLeft, CheckCircle } from "lucide-react";
import Link from "next/link";
import { InlineError } from "@/components/error-state";

interface CreateModelForm {
  name: string;
  description: string;
  file: File | null;
  text: string;
}

export default function CreateModelPage() {
  const router = useRouter();
  const [form, setForm] = useState<CreateModelForm>({
    name: "",
    description: "",
    file: null,
    text: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleInputChange = (field: keyof CreateModelForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError(null);
  };

  const handleFileSelect = (file: File) => {
    setForm((prev) => ({ ...prev, file }));
    setError(null);

    // 自动填充模型名称（如果为空）
    if (!form.name && file.name) {
      const nameWithoutExt = file.name.split(".").slice(0, -1).join(".");
      setForm((prev) => ({ ...prev, name: nameWithoutExt }));
    }
  };

  const handleFileRemove = () => {
    setForm((prev) => ({ ...prev, file: null }));
  };

  const validateForm = () => {
    if (!form.name.trim()) {
      setError("请输入模型名称");
      return false;
    }
    if (!form.file) {
      setError("请选择音频文件");
      return false;
    }
    if (!form.text.trim()) {
      setError("请输入音频对应的文本内容");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      // 后端期望的字段名
      formData.append("title", form.name.trim());
      formData.append("description", form.description.trim());
      formData.append("voices", form.file!); // 音频文件
      formData.append("texts", form.text.trim()); // 用户输入的文本
      formData.append("visibility", "private");
      formData.append("train_mode", "fast");
      formData.append("enhance_audio_quality", "true");

      const response = await fetch("/api/models", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        setSuccess(true);

        // 延迟跳转以显示成功消息
        setTimeout(() => {
          router.push("/models");
        }, 2000);
      } else {
        const errorData = await response.json();
        setError(errorData.error || "模型创建失败，请重试");
      }
    } catch (error) {
      console.error("Create model error:", error);
      setError("网络错误，请检查连接后重试");
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-4">
          <Link href="/models">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回模型列表
            </Button>
          </Link>
        </div>

        <Card className="max-w-md mx-auto text-center">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center space-y-4">
              <div className="p-4 bg-green-100 rounded-full">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">模型创建成功！</h3>
                <p className="text-sm text-muted-foreground">
                  模型 &quot;{form.name}&quot;
                  已开始训练，通常需要几分钟时间完成。
                </p>
                <p className="text-xs text-muted-foreground">
                  正在跳转到模型列表页面...
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Link href="/models">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回模型列表
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">创建声音模型</h1>
          <p className="text-muted-foreground">
            上传音频文件并训练您的专属声音模型
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Model Info Card */}
          <Card>
            <CardHeader>
              <CardTitle>模型信息</CardTitle>
              <CardDescription>为您的声音模型设置基本信息</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">模型名称 *</Label>
                <Input
                  id="name"
                  placeholder="例如：我的声音模型"
                  value={form.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">模型描述（可选）</Label>
                <Textarea
                  id="description"
                  placeholder="简单描述这个声音模型的特点..."
                  value={form.description}
                  onChange={(e) =>
                    handleInputChange("description", e.target.value)
                  }
                  disabled={isLoading}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="text">音频文本内容 *</Label>
                <Textarea
                  id="text"
                  placeholder="请输入音频文件中说话的内容，这将帮助AI更好地学习您的声音特征..."
                  value={form.text}
                  onChange={(e) => handleInputChange("text", e.target.value)}
                  disabled={isLoading}
                  rows={4}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  请准确输入音频中的说话内容，包括标点符号。文本与音频的匹配度将影响模型质量。
                </p>
              </div>
            </CardContent>
          </Card>

          {/* File Upload Card */}
          <Card>
            <CardHeader>
              <CardTitle>音频文件上传</CardTitle>
              <CardDescription>上传用于训练声音模型的音频文件</CardDescription>
            </CardHeader>
            <CardContent>
              <FileUpload
                onFileSelect={handleFileSelect}
                onFileRemove={handleFileRemove}
                selectedFile={form.file}
              />
            </CardContent>
          </Card>

          {/* Tips Card */}
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="pt-6">
              <h4 className="font-medium text-blue-900 mb-2">
                💡 获得最佳效果的建议
              </h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• 音频长度建议 10-30 秒，内容清晰自然</li>
                <li>• 选择安静环境录制，避免背景噪音</li>
                <li>• 语调自然，语速适中</li>
                <li>• 包含丰富的语调变化会有更好的效果</li>
                <li>• 支持中文、英文等多种语言</li>
              </ul>
            </CardContent>
          </Card>

          {/* Error Display */}
          {error && <InlineError message={error} />}

          {/* Submit Button */}
          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isLoading}
            >
              取消
            </Button>
            <Button
              type="submit"
              disabled={
                isLoading ||
                !form.name.trim() ||
                !form.file ||
                !form.text.trim()
              }
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  创建中...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  创建模型
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
