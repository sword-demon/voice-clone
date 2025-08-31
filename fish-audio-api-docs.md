# Fish Audio API 文档

## 平台概述

Fish Audio 是一个提供先进音频生成技术的平台，专注于语音克隆和文本转语音(TTS)功能。

### 主要特色
- 提供 Python SDK（可在 GitHub 和 PyPI 上获取）
- 支持高级文本转语音(TTS)功能
- 支持语音克隆和精细语音生成
- 提供完整的 API 参考和文档
- 支持实时 TTS 和 WebSocket 连接

## API 认证

### 获取 API Key
- 在 https://fish.audio/go-api/ 生成新的 API key
- 使用 Bearer 认证：`Authorization: Bearer YOUR_API_KEY`

### 使用限制
- 每个端点都有特定的速率限制
- 详细的速率限制信息可在文档的"Rate Limits"部分找到

## 主要 API 端点

### 1. 钱包相关 (Wallet)
- **GET /wallet/{user_id}/api-credit**: 获取 API 积分余额
- **GET /wallet/{user_id}/package**: 获取用户高级套餐信息

### 2. 模型管理 (Model)
- **GET /model**: 列出模型（支持分页和过滤）
- **POST /model**: 创建新模型
- **GET /model/{id}**: 获取特定模型信息
- **PATCH /model/{id}**: 更新模型
- **DELETE /model/{id}**: 删除模型

### 3. OpenAPI v1 端点
- **POST /v1/tts**: 文本转语音
- **POST /v1/asr**: 语音转文本

### 4. WebSocket 实时 TTS
- **WebSocket URL**: `wss://api.fish.audio/v1/tts/live`
- 支持实时文本流转语音
- 使用 MessagePack 编码

## 文本转语音 (TTS) API

### 基本用法

#### HTTP API
```
Method: POST
URL: https://api.fish.audio/v1/tts
Content-Type: application/msgpack
Headers:
  - Authorization: Bearer YOUR_API_KEY
  - model: speech-1.5|speech-1.6|s1|s1-mini (可选)
```

#### 支持的音频格式
- **WAV/PCM**: 8-44.1kHz, 16-bit, mono
- **MP3**: 32-44.1kHz, mono, 64-192kbps
- **Opus**: 48kHz, mono, 24-64kbps

#### Python SDK 示例
```python
from fish_audio_sdk import Session, TTSRequest, ReferenceAudio

session = Session("your_api_key")

# 使用预上传的模型ID
with open("output.mp3", "wb") as f:
    for chunk in session.tts(TTSRequest(
        reference_id="MODEL_ID_UPLOADED_OR_CHOSEN_FROM_PLAYGROUND",
        text="Hello, world!"
    )):
        f.write(chunk)
```

#### 原生 API 示例 (使用 httpx)
```python
import httpx
import ormsgpack
from pydantic import BaseModel

class ServeReferenceAudio(BaseModel):
    audio: bytes
    text: str

class ServeTTSRequest(BaseModel):
    text: str
    chunk_length: int = 200
    format: str = "mp3"
    mp3_bitrate: int = 128
    references: list[ServeReferenceAudio] = []
    reference_id: str | None = None
    normalize: bool = True
    latency: str = "normal"

request = ServeTTSRequest(
    text="Hello, world!",
    references=[
        ServeReferenceAudio(
            audio=open("lengyue.wav", "rb").read(),
            text="Text in reference AUDIO",
        )
    ],
)

with httpx.Client() as client, open("hello.mp3", "wb") as f:
    with client.stream(
        "POST",
        "https://api.fish.audio/v1/tts",
        content=ormsgpack.packb(request, option=ormsgpack.OPT_SERIALIZE_PYDANTIC),
        headers={
            "authorization": "Bearer YOUR_API_KEY",
            "content-type": "application/msgpack",
            "model": "speech-1.6",
        },
        timeout=None
    ) as response:
        for chunk in response.iter_bytes():
            f.write(chunk)
```

### WebSocket 实时 TTS

#### 连接信息
```
URL: wss://api.fish.audio/v1/tts/live
Headers:
  - Authorization: Bearer YOUR_API_KEY
  - model: speech-1.5|speech-1.6|s1|s1-mini (可选)
```

#### WebSocket 事件

##### 初始化会话 (start)
```json
{
  "event": "start",
  "request": {
    "text": "",
    "latency": "normal",
    "format": "opus",
    "temperature": 0.7,
    "top_p": 0.7,
    "reference_id": "MODEL_ID_UPLOADED_OR_CHOSEN_FROM_PLAYGROUND"
  }
}
```

##### 发送文本块 (text)
```json
{
  "event": "text",
  "text": "Hello world "
}
```

##### 强制刷新缓冲区 (flush)
```json
{
  "event": "flush"
}
```

##### 结束会话 (stop)
```json
{
  "event": "stop"
}
```

##### 接收音频数据 (audio)
```json
{
  "event": "audio",
  "audio": "<binary_audio_data>",
  "time": 3.012
}
```

## 语音转文本 (ASR) API

### HTTP API
```
Method: POST
URL: https://api.fish.audio/v1/asr
Content-Type: multipart/form-data 或 application/msgpack
```

### Python SDK 示例
```python
from fish_audio_sdk import Session, ASRRequest

session = Session("your_api_key")

with open("input_audio.mp3", "rb") as audio_file:
    audio_data = audio_file.read()

# 自动检测语言
response = session.asr(ASRRequest(audio=audio_data))

# 指定语言
response = session.asr(ASRRequest(audio=audio_data, language="en"))

# 启用精确时间戳
response = session.asr(ASRRequest(audio=audio_data, ignore_timestamps=False))

print(f"转录文本: {response.text}")
print(f"音频时长: {response.duration} seconds")

for segment in response.segments:
    print(f"片段: {segment.text}")
    print(f"开始时间: {segment.start}, 结束时间: {segment.end}")
```

### 原生 API 示例
```python
import httpx
import ormsgpack

with open("input_audio.mp3", "rb") as audio_file:
    audio_data = audio_file.read()

request_data = {
    "audio": audio_data,
    "language": "en",
    "ignore_timestamps": False
}

with httpx.Client() as client:
    response = client.post(
        "https://api.fish.audio/v1/asr",
        headers={
            "Authorization": "Bearer YOUR_API_KEY",
            "Content-Type": "application/msgpack",
        },
        content=ormsgpack.packb(request_data),
    )

result = response.json()
print(f"转录文本: {result['text']}")
```

## 模型管理

### 创建模型

#### 使用 Python SDK
```python
from fish_audio_sdk import Session

session = Session("your_api_key")

model = session.create_model(
    title="test",
    description="test",
    voices=[voice_file.read(), other_voice_file.read()],
    cover_image=image_file.read(),
)
```

#### 使用原生 API
```python
import requests

response = requests.post(
    "https://api.fish.audio/model",
    files=[
        ("voices", open("hello.mp3", "rb")),
        ("voices", open("test.wav", "rb")),
    ],
    data=[
        ("visibility", "private"),
        ("type", "tts"),
        ("title", "Demo"),
        ("train_mode", "fast"),
        ("enhance_audio_quality", "true"),
        ("texts", "text1"),
        ("texts", "text2"),
    ],
    headers={
        "Authorization": "Bearer YOUR_API_KEY",
    },
)
```

### 列出模型
```
GET /model?page_size=10&page_number=1&self=true&sort_by=created_at
```

支持的查询参数：
- `page_size`: 页面大小
- `page_number`: 页码
- `title`: 按标题过滤
- `tag`: 按标签过滤
- `self`: 仅返回用户创建的模型
- `author_id`: 按作者ID过滤
- `language`: 按语言过滤
- `sort_by`: 排序方式 (score, task_count, created_at)

## 精细控制功能

### 韵律控制
```json
"prosody": {
  "speed": 1.0,    // 语速 (0.5-2.0)
  "volume": 0      // 音量调节 (dB)
}
```

### 音素控制

#### 英语 (CMU Arpabet)
```
标准: "I am an engineer."
音素控制: "I am an <|phoneme_start|>EH N JH AH N IH R<|phoneme_end|>."
```

#### 中文 (拼音)
```
标准: "我是一个工程师。"
音素控制: "我是一个<|phoneme_start|>gong1<|phoneme_end|><|phoneme_start|>cheng2<|phoneme_end|><|phoneme_start|>shi1<|phoneme_end|>。"
```

### 副语言特效
- `(break)`: 短暂停顿
- `(long-break)`: 长停顿
- `(breath)`: 呼吸声
- `(laugh)`: 笑声
- `(cough)`: 咳嗽声
- `(lip-smacking)`: 咂嘴声
- `(sigh)`: 叹息声

示例：
```
标准: "I am an engineer."
添加副语言: "I am, um, an (break) engineer."
```

## 开发者计划

### 佣金追踪
在API请求头中包含 `developer-id` 来追踪佣金：
```
POST /v1/tts
Host: api.fish.audio
developer-id: your_developer_id
```

## 安装依赖

### Python SDK
```bash
pip install fish-audio-sdk
```

### 原生API依赖
```bash
pip install httpx ormsgpack pydantic
```

### WebSocket 实时示例依赖
```bash
pip install websockets ormsgpack openai
```

### 音频播放 (MPV)
- macOS: `brew install mpv`
- Linux: `apt-get install mpv`

## 注意事项

1. **认证**: 所有API请求都需要有效的Bearer token
2. **格式**: 推荐使用MessagePack格式以获得最佳性能
3. **音频质量**: 创建模型时可启用 `enhance_audio_quality` 来去除背景噪音
4. **规范化**: 对于精细控制，建议设置 `normalize: false`
5. **延迟**: `balanced` 模式可降低延迟至300ms，但可能影响稳定性
6. **WebSocket**: 适用于实时应用，支持流式文本输入
7. **速率限制**: 注意每个端点的速率限制要求

## 官方资源

- 官方文档: https://docs.fish.audio/
- API 参考: https://docs.fish.audio/api-reference/
- Python SDK: 可在 GitHub 和 PyPI 获取
- API Key 生成: https://fish.audio/go-api/