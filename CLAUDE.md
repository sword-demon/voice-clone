# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

在项目根目录下我创建了一个 todo 文件，每次开发之前，你都应该先将我们商量好的代办任务添加到这个文件中。每完成一个任务时，记得把对应的任务标记为已完成，这样可以方便我们实时跟踪开发进度。

合理使用 Task 工具创建多个子代理来提高开发的效率，每个子代理负责一个独立的任务，互不干扰，支持并行开发。

## 项目概述

基于 Fish Audio API 的声音克隆和文本转语音平台，使用 Next.js 14 + TypeScript + Tailwind CSS + SQLite 技术栈开发。

## 核心技术栈

- **前端**: Next.js 14.2.5, TypeScript 5, React 18
- **样式**: Tailwind CSS v3.4.0 + PostCSS + Autoprefixer
- **UI组件**: shadcn/ui + Radix UI + lucide-react
- **数据库**: SQLite + Drizzle ORM 0.44.5
- **API服务**: Fish Audio API (声音克隆和TTS)
- **包管理器**: pnpm

## 开发命令

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev

# 构建生产版本
pnpm build

# 启动生产服务器
pnpm start

# 代码检查和格式化
pnpm lint

# 数据库相关
pnpm drizzle-kit generate # 生成Drizzle迁移文件
pnpm drizzle-kit push     # 应用数据库更改
pnpm drizzle-kit studio  # 打开Drizzle Studio
```

## 项目架构

### 数据库模型 (Drizzle Schema)
- **modelsTable**: 声音模型管理 (id, name, fishAudioId, status, type, etc.)
- **voiceFilesTable**: 音频文件存储 (modelId, fileName, filePath, text, duration)
- **ttsRequestsTable**: TTS请求记录 (modelId, text, format, status, outputPath)
- **settingsTable**: API配置管理 (apiKey, isValid, lastValidatedAt)
- **fileUploadsTable**: 文件上传管理 (fileName, filePath, size, purpose, status)

### API 路由结构
```
/api/
├── settings/         # API Key配置和验证
├── models/          # 模型管理 (CRUD操作)
│   └── [id]/        # 单个模型操作
├── tts/             # 文本转语音服务
│   ├── stream/      # 流式TTS
│   └── [id]/download/  # TTS文件下载
├── files/           # 文件管理
│   ├── [id]/        # 文件操作
│   ├── cleanup/     # 文件清理
│   └── [id]/download/  # 文件下载
├── logs/            # 系统日志
└── database/        # 数据库管理
    ├── init/        # 数据库初始化
    └── backup/      # 数据库备份
```

### 页面路由
- `/` - 主页面和功能导航
- `/models` - 模型列表和管理
- `/models/create` - 创建新模型
- `/tts` - 文本转语音操作
- `/settings` - API设置页面

### 核心工具类
- `FishAudioClient` (src/lib/fish-audio-client.ts): Fish Audio API客户端封装
- `get-fish-client.ts`: 获取配置好的Fish Audio客户端实例
- `db.ts`: Drizzle数据库客户端和模式
- `logger.ts`: 日志记录工具
- `error-handler.ts`: 全局错误处理
- `file-utils.ts`: 文件操作工具
- `utils.ts`: 通用工具函数 (含cn className合并函数)

## 开发注意事项

### Fish Audio API 集成
- API Base URL: `https://api.fish.audio`
- 使用Bearer认证: `Authorization: Bearer {API_KEY}`
- 支持模型创建、TTS生成、文件上传等功能
- API文档详见 `fish-audio-api-docs.md`

### 文件处理
- 支持音频文件上传 (用于声音克隆)
- 生成的TTS文件存储在本地
- 文件路径使用相对路径存储在数据库中
- 支持文件下载和播放功能

### 数据库操作
- 使用Drizzle ORM进行数据库操作
- SQLite数据库文件: `dev.db`
- 所有模型关系已在schema中定义
- 支持类型安全的查询和关联操作

### UI/UX 特色
- 现代化玻璃拟态设计风格
- 完全响应式布局
- shadcn/ui组件系统
- 支持深色/浅色主题切换
- 平滑过渡动画效果

### 错误处理
- 全局错误处理中间件
- API错误统一格式化
- 用户友好的错误提示
- 详细的日志记录系统

## 环境配置

确保创建 `.env.local` 文件：
```
DATABASE_URL="file:./dev.db"
```

## Drizzle ORM 使用指南

### 基本查询示例

```typescript
import { db } from '@/lib/db'
import { settingsTable, modelsTable } from '@/db/schema'
import { eq, desc, and, or } from 'drizzle-orm'

// 查询单条记录
const settings = await db.select().from(settingsTable)
  .where(eq(settingsTable.isValid, true))
  .orderBy(desc(settingsTable.createdAt))
  .limit(1)
const result = settings[0]

// 插入记录
const [newModel] = await db.insert(modelsTable).values({
  name: '模型名称',
  fishAudioId: 'fish_id',
  status: 'pending'
}).returning()

// 更新记录
const [updatedModel] = await db.update(modelsTable)
  .set({ status: 'completed', updatedAt: new Date().toISOString() })
  .where(eq(modelsTable.id, modelId))
  .returning()

// 删除记录
await db.delete(modelsTable).where(eq(modelsTable.id, modelId))
```

## 测试脚本

项目包含测试脚本：
- `scripts/test-db.js` - 数据库连接测试
- `scripts/test-backend.js` - 后端API测试

## 迁移记录

本项目已从 Prisma ORM 迁移到 Drizzle ORM，主要改动：
1. 数据库 Schema 重新定义为 Drizzle 格式
2. 所有 API 路由中的数据库查询已更新
3. Client Component 事件处理器错误已修复
4. 现在使用 LibSQL 客户端作为 SQLite 驱动