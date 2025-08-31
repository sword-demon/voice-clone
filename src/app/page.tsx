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
  Mic2,
  ListMusic,
  Settings,
  ArrowRight,
  Sparkles,
  Zap,
  Shield,
} from "lucide-react";
import { ClientApiKeyDialog } from "@/components/client-api-key-dialog";

export default function Home() {
  const features = [
    {
      title: "模型管理",
      description: "上传音频文件，创建自定义声音模型",
      href: "/models",
      icon: ListMusic,
    },
    {
      title: "文本转语音",
      description: "使用创建的模型将文本转换为自然语音",
      href: "/tts",
      icon: Mic2,
    },
    {
      title: "API 设置",
      description: "配置 Fish Audio API Key 以开始使用",
      href: "/settings",
      icon: Settings,
    },
  ];

  const highlights = [
    {
      icon: Sparkles,
      title: "AI 驱动",
      description: "先进的深度学习技术",
    },
    {
      icon: Zap,
      title: "快速生成",
      description: "秒级语音合成体验",
    },
    {
      icon: Shield,
      title: "本地部署",
      description: "数据安全完全可控",
    },
  ];

  return (
    <div className="space-y-20">
      {/* Hero Section */}
      <div className="text-center space-y-10 py-20">
        <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl md:text-7xl hero-title">
          声音克隆网站
        </h1>

        <p className="mx-auto max-w-[650px] text-slate-600 dark:text-slate-400 text-xl leading-relaxed">
          基于{" "}
          <span className="font-semibold text-blue-600 dark:text-blue-400">
            Fish Audio API
          </span>{" "}
          的专业声音克隆平台。 只需几分钟，就能创建属于你的专属声音模型。
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mt-12">
          <Button asChild size="lg" className="modern-button">
            <Link href="/models" className="flex items-center space-x-2">
              <span>立即开始</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </Button>
          <ClientApiKeyDialog
            trigger={
              <Button variant="outline" size="lg" className="modern-button">
                <Settings className="h-5 w-5 mr-2" />
                配置 API
              </Button>
            }
          />
        </div>
      </div>

      {/* Highlights */}
      <div className="grid md:grid-cols-3 gap-8">
        {highlights.map((highlight) => (
          <div
            key={highlight.title}
            className="text-center space-y-4 p-8 modern-card"
          >
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl icon-container">
              <highlight.icon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="font-bold text-lg text-slate-900 dark:text-slate-100">
              {highlight.title}
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              {highlight.description}
            </p>
          </div>
        ))}
      </div>

      {/* Features Grid */}
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <Card key={feature.title} className="group modern-card">
            <CardHeader className="pb-6">
              <div className="flex items-center space-x-4 mb-6">
                <div className="p-3 rounded-2xl icon-container">
                  <feature.icon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <CardTitle className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {feature.title}
                </CardTitle>
              </div>
              <CardDescription className="leading-relaxed text-base text-slate-600 dark:text-slate-400">
                {feature.description}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full modern-button">
                <Link
                  href={feature.href}
                  className="flex items-center justify-center space-x-2"
                >
                  <span>开始使用</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Start Guide */}
      <Card className="glass-effect">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-3xl mb-3 text-slate-900 dark:text-slate-100">
                快速开始指南
              </CardTitle>
              <CardDescription className="text-lg text-slate-600 dark:text-slate-400">
                只需四个简单步骤，即可体验 AI 声音克隆
              </CardDescription>
            </div>
            <ClientApiKeyDialog
              trigger={
                <Button
                  className="rounded-xl px-6 py-3 font-semibold transition-all duration-200"
                  style={{
                    background: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
                    boxShadow: "0 10px 20px rgba(59, 130, 246, 0.3)",
                    color: "white",
                  }}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  快速配置 API
                </Button>
              }
            />
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: "01",
                title: "配置 API",
                description: "设置你的 Fish Audio API Key",
                icon: Settings,
              },
              {
                step: "02",
                title: "上传音频",
                description: "上传清晰的声音样本文件",
                icon: ListMusic,
              },
              {
                step: "03",
                title: "训练模型",
                description: "等待 AI 学习你的声音特征",
                icon: Zap,
              },
              {
                step: "04",
                title: "生成语音",
                description: "输入文本即可生成专属语音",
                icon: Mic2,
              },
            ].map((step) => (
              <div
                key={step.step}
                className="text-center space-y-4 p-6 rounded-2xl bg-gradient-to-br from-white/90 to-white/60 dark:from-slate-800/90 dark:to-slate-800/60 border-2 border-blue-100/50 dark:border-slate-700/50 backdrop-blur-sm hover:shadow-xl hover:border-blue-200/70 dark:hover:border-slate-600/70 transition-all duration-300 hover:-translate-y-1"
              >
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-white font-bold text-xl shadow-xl">
                  {step.step}
                </div>
                <div className="space-y-2">
                  <h4 className="font-bold text-lg text-slate-800 dark:text-slate-100">
                    {step.title}
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
