# 🎤 声音克隆网站

基于 Fish Audio API 开发的专业声音克隆和文本转语音平台，支持高质量的语音合成和个性化声音模型训练。

## 🚀 技术栈

- **前端框架**: Next.js 14.2.5 + TypeScript 5 + App Router
- **样式系统**: Tailwind CSS v3.4.0 + PostCSS + Autoprefixer
- **UI 组件库**: shadcn/ui + Radix UI + lucide-react
- **数据库**: SQLite + **Drizzle ORM** (已从 Prisma 迁移)
- **AI 服务**: Fish Audio API (声音克隆和 TTS)
- **包管理器**: pnpm
- **开发工具**: ESLint + TypeScript

## 📦 主要依赖

### 生产依赖

```json
{
  "@libsql/client": "^0.14.0",
  "drizzle-orm": "^0.36.1",
  "@radix-ui/react-dialog": "^1.1.15",
  "@radix-ui/react-label": "^2.1.7",
  "@radix-ui/react-select": "^2.2.6",
  "@radix-ui/react-slot": "^1.2.3",
  "axios": "^1.11.0",
  "class-variance-authority": "^0.7.1",
  "clsx": "^2.1.1",
  "form-data": "^4.0.4",
  "lucide-react": "^0.542.0",
  "msgpack-lite": "^0.1.26",
  "next": "14.2.5",
  "react": "^18",
  "react-dom": "^18",
  "react-dropzone": "^14.3.8",
  "tailwind-merge": "^3.3.1",
  "tailwindcss": "^3.4.0",
  "tailwindcss-animate": "^1.0.7"
}
```

### 开发依赖

```json
{
  "drizzle-kit": "^0.28.1",
  "@types/form-data": "^2.2.1",
  "@types/msgpack-lite": "^0.1.11",
  "@types/multer": "^2.0.0",
  "@types/node": "^20",
  "@types/react": "^18",
  "@types/react-dom": "^18",
  "autoprefixer": "^10.4.16",
  "eslint": "^8",
  "eslint-config-next": "14.2.5",
  "postcss": "^8.4.32",
  "typescript": "^5"
}
```

## 🏗️ 项目架构

### 数据库设计

```sql
-- 声音模型表
CREATE TABLE models (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  fishAudioId TEXT NOT NULL,
  status TEXT DEFAULT 'pending', -- pending, processing, completed, failed
  type TEXT DEFAULT 'tts',
  visibility TEXT DEFAULT 'private',
  trainMode TEXT DEFAULT 'fast',
  enhanceAudioQuality BOOLEAN DEFAULT true,
  voiceFilesCount INTEGER DEFAULT 0,
  createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
  updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 音频文件表
CREATE TABLE voice_files (
  id TEXT PRIMARY KEY,
  modelId TEXT NOT NULL,
  fileName TEXT NOT NULL,
  filePath TEXT NOT NULL,
  text TEXT NOT NULL,
  size INTEGER NOT NULL,
  mimeType TEXT NOT NULL,
  createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (modelId) REFERENCES models(id)
);

-- TTS请求记录表
CREATE TABLE tts_requests (
  id TEXT PRIMARY KEY,
  modelId TEXT,
  text TEXT NOT NULL,
  format TEXT DEFAULT 'mp3',
  status TEXT DEFAULT 'pending',
  outputPath TEXT,
  duration REAL,
  createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
  completedAt TEXT,
  FOREIGN KEY (modelId) REFERENCES models(id)
);

-- API设置表
CREATE TABLE settings (
  id TEXT PRIMARY KEY,
  apiKey TEXT NOT NULL,
  isValid BOOLEAN DEFAULT false,
  lastValidatedAt TEXT,
  createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
  updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
);
```

### API 路由

- `/api/settings` - API Key 配置和验证
- `/api/models` - 模型管理 (创建/查询/删除/状态同步)
- `/api/models/sync-status` - 模型状态同步
- `/api/tts` - 文本转语音服务
- `/api/wallet` - Fish Audio 账户余额查询
- `/api/files` - 文件管理和下载

### 页面路由

- `/` - 主页面和功能导航
- `/models` - 模型管理页面
- `/models/create` - 创建新模型
- `/models/sync` - 模型状态同步页面
- `/tts` - 文本转语音页面
- `/settings` - API 设置页面

## 🎨 UI 设计特色

- **现代化设计**: 玻璃拟态效果、渐变背景
- **响应式布局**: 支持桌面和移动设备
- **状态指示**: 实时显示模型训练和 TTS 状态
- **动画效果**: 平滑的过渡和交互动画
- **错误处理**: 完善的错误提示和恢复机制

## 🚦 快速开始

### 1. 克隆项目

```bash
git clone <repository-url>
cd voice-clone
```

### 2. 安装依赖

```bash
pnpm install
```

### 3. 配置环境变量

```bash
# 复制环境变量模板
cp .env.local.example .env.local

# 编辑环境变量
echo "DATABASE_URL=file:./dev.db" > .env.local
```

### 4. 初始化数据库

```bash
# 生成数据库文件和表结构
pnpm drizzle-kit generate
pnpm drizzle-kit push
```

### 5. 启动开发服务器

```bash
pnpm dev
```

访问 `http://localhost:3003` 开始使用。

## 📋 详细使用流程

### 第一步：配置 Fish Audio API Key

1. **获取 API Key**:

   - 访问 [Fish Audio 官网](https://fish.audio/go-api/)
   - 注册账号并生成 API Key
   - 确保账户有足够的 API 余额

2. **配置 API Key**:

   - 访问 `/settings` 页面
   - 输入 API Key 并点击验证
   - 系统会自动验证 Key 的有效性

3. **检查账户余额**:
   ```bash
   curl "http://localhost:3003/api/wallet"
   ```

### 第二步：创建声音模型

1. **准备训练材料**:

   - 音频文件: WAV/MP3 格式，建议 5-10 个文件
   - 每个文件时长: 10-30 秒为佳
   - 音频质量: 清晰、无噪声、单人说话
   - 转录文本: 与音频内容完全对应

2. **创建模型**:

   - 访问 `/models/create` 页面
   - 上传音频文件和对应文本
   - 选择训练模式 (Fast/Standard)
   - 提交开始训练

3. **监控训练状态**:
   - 访问 `/models` 查看模型列表
   - 使用 "刷新状态" 功能同步最新状态
   - 或访问 `/models/sync` 批量同步

### 第三步：文本转语音

1. **选择模型**:

   - 访问 `/tts` 页面
   - 从下拉框选择已训练完成的模型
   - 系统只显示状态为 "completed" 的模型

2. **生成语音**:

   - 输入要转换的文本 (最多 1000 字符)
   - 选择音频格式 (MP3/WAV/Opus)
   - 调整参数 (可选)
   - 点击 "开始生成语音"

3. **播放和下载**:
   - 使用内置播放器预听效果
   - 点击下载按钮保存音频文件

## 🔧 高级配置

### 模型训练参数

```typescript
interface ModelConfig {
  train_mode: "fast" | "standard"; // 训练速度：快速(3-10分钟) vs 标准(15-30分钟)
  enhance_audio_quality: boolean; // 是否增强音频质量(去噪)
  visibility: "private" | "public"; // 模型可见性
}
```

### TTS 参数调优

```typescript
interface TTSConfig {
  temperature: 0.1-1.0      // 语音随机性 (推荐: 0.7)
  top_p: 0.1-1.0           // 词汇多样性 (推荐: 0.7)
  chunk_length: 100-300     // 分块长度 (推荐: 200)
  latency: 'normal' | 'balanced'  // 延迟模式
  normalize: boolean        // 文本规范化
}
```

### 状态同步机制

系统提供自动状态同步功能：

1. **手动同步**: 在模型页面点击 "刷新状态"
2. **批量同步**: 访问 `/models/sync` 同步所有模型
3. **API 同步**:

   ```bash
   # 同步单个模型
   curl -X POST "http://localhost:3003/api/models/sync-status" \
     -H "Content-Type: application/json" \
     -d '{"modelId": "your-model-id"}'

   # 批量同步所有模型
   curl "http://localhost:3003/api/models/sync-status"
   ```

## 🚨 故障排除

### 模型训练问题

**问题**: 模型一直显示 "训练中"

- **原因**: 状态未同步或训练确实较慢
- **解决**: 使用状态同步功能检查真实状态

**问题**: 训练失败

- **检查**: 音频文件格式和质量
- **检查**: 文本与音频内容是否匹配
- **检查**: API 余额是否充足

### TTS 转换问题

**问题**: 402 错误 "API key invalid or no credit left"

- **原因**: API 余额不足 (与模型训练余额分离)
- **解决**: 访问 Fish Audio 官网充值 API 余额

**问题**: 模型选择框为空

- **检查**: 是否有状态为 "completed" 的模型
- **解决**: 等待模型训练完成或使用状态同步

### 数据库问题

```bash
# 重置数据库
rm dev.db
pnpm drizzle-kit push

# 查看数据库内容
pnpm drizzle-kit studio
```

## 🔍 开发者指南

### 项目结构

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API路由
│   ├── models/            # 模型管理页面
│   ├── tts/              # TTS页面
│   └── settings/         # 设置页面
├── components/            # React组件
│   ├── ui/               # shadcn/ui组件
│   └── ...               # 自定义组件
├── lib/                  # 工具库
│   ├── db.ts             # Drizzle数据库连接
│   ├── fish-audio-client.ts  # Fish Audio API客户端
│   └── ...
├── db/                   # 数据库相关
│   └── schema.ts         # Drizzle数据库架构
└── types/                # TypeScript类型定义
```

### 扩展开发

1. **添加新的模型类型**: 修改 `src/db/schema.ts` 和相关 API
2. **集成其他 TTS 服务**: 实现新的客户端类似 `fish-audio-client.ts`
3. **增加音频处理**: 扩展 `src/lib/file-utils.ts`

### 部署说明

```bash
# 构建生产版本
pnpm build

# 启动生产服务器
pnpm start
```

## 📊 系统监控

### 日志查看

开发环境下，所有 API 调用和错误都会在控制台输出详细日志。

### 性能监控

- TTS 请求响应时间
- 模型训练状态检查
- 文件上传和处理性能

## 🤝 贡献指南

1. Fork 项目仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add amazing feature'`)
4. 推送分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

## 📄 许可证

本项目基于 MIT 许可证开源。

## 🙏 致谢

- [Fish Audio](https://fish.audio/) - 提供 AI 语音服务
- [Next.js](https://nextjs.org/) - React 框架
- [Drizzle ORM](https://orm.drizzle.team/) - 类型安全的 ORM
- [shadcn/ui](https://ui.shadcn.com/) - 现代 UI 组件库
- [Tailwind CSS](https://tailwindcss.com/) - CSS 框架

---
