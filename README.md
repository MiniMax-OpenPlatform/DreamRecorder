# DreamRecorder - 梦境记录器 ✨

一个基于 MiniMax AI 的梦境记录与可视化工具，帮助您通过对话的形式完善梦境描述，并生成对应的艺术图像和视频。

## 功能特点

- 🎭 **AI梦境引导师**：通过温柔耐心的对话，引导您逐步完善梦境描述
- 🎨 **图像生成**：将完善的梦境描述转化为艺术图像
- 🎬 **视频生成**：基于生成的图像创建梦幻视频（图生视频）
- 🔊 **语音播放**：将 AI 回复转为语音播放，增强沉浸感
- 📖 **梦境日记**：保存和管理您的梦境记录（包含图片和视频）
- ✨ **梦幻界面**：沉浸式的视觉体验

## 技术栈

### 后端
- **框架**: Flask 3.x
- **CORS**: Flask-CORS
- **HTTP 客户端**: Requests

### 前端
- **纯前端**: HTML5 / CSS3 / JavaScript (ES6+)
- **无构建工具**: 零依赖，开箱即用

### AI 能力（MiniMax API）
- **对话模型**: MiniMax-Text-01
- **图像生成**: Image-01 (文生图)
- **视频生成**: MiniMax-Hailuo-2.3-Fast (图生视频，6秒 1080P)
- **语音合成**: Speech-2.6-HD

### 部署
- **容器化**: Docker
- **镜像仓库**: Harbor (txharbor.xaminim.com)
- **编排**: 支持 Kubernetes / Docker Compose

## 快速开始

### 方式一：本地运行

#### 1. 安装依赖

```bash
# 使用 pip
pip install -r requirements.txt

# 或使用 uv（推荐）
uv sync
```

#### 2. 启动服务器

```bash
# 直接运行
python server.py

# 或使用 uv
uv run python server.py
```

#### 3. 访问应用

打开浏览器访问：`http://127.0.0.1:5000`

### 方式二：Docker 部署

#### 1. 构建镜像

```bash
docker build -t dream-recorder .
```

#### 2. 运行容器

```bash
docker run -d \
  --name dream-recorder \
  -p 8896:8896 \
  dream-recorder
```

#### 3. 访问应用

打开浏览器访问：`http://localhost:8896`

### 方式三：使用预构建镜像

```bash
# 从 Harbor 拉取镜像
docker pull txharbor.xaminim.com/minimax-pub/bedrock/minimax-dream:latest

# 运行容器
docker run -d \
  --name dream-recorder \
  -p 8896:8896 \
  txharbor.xaminim.com/minimax-pub/bedrock/minimax-dream:latest
```

## 使用说明

### 1. 输入 API Key

首次使用时，需要输入您的 [MiniMax API Key](https://platform.minimaxi.com/)。

> **获取 API Key**: 访问 [MiniMax 开放平台](https://platform.minimaxi.com/) 注册并获取

### 2. 梦境对话

- 在"梦境对话"页面，描述您的梦境
- AI 引导师会通过提问帮助您完善细节
- 对话过程中可以随时生成图片或播放语音

### 3. 生成图像

- 当您满意当前梦境描述后，点击"生成图片"
- 系统会基于梦境描述生成艺术图像
- 可以将梦境和图像保存到日记

### 4. 生成视频

- 保存梦境后，系统会自动生成梦境视频
- 视频以生成的图像作为首帧，时长 6 秒
- 视频生成通常需要 30-60 秒
- 生成完成后可在"我的梦境"页面查看

### 5. 查看日记

- 在"我的梦境"页面可以查看所有保存的梦境记录
- 包含时间戳、梦境描述、生成图像和梦境视频

## API 接口

### 认证与会话
- `POST /api/set-key` - 设置 API Key（保存在 session 中）

### AI 对话
- `POST /api/chat` - 与 AI 梦境引导师对话
- `POST /api/save-conversation` - 保存对话历史
- `GET /api/get-conversation` - 获取对话历史

### 多模态生成
- `POST /api/text-to-audio` - 文字转语音（TTS）
- `POST /api/text-to-image` - 文字生成图像
- `POST /api/generate-video` - 图像生成视频（I2V）
- `POST /api/check-video-status` - 查询视频生成状态

### 梦境管理
- `POST /api/save-dream` - 保存梦境到日记
- `GET /api/get-dreams` - 获取梦境列表
- `POST /api/delete-dream` - 删除指定梦境

## 文件结构

```
DreamRecorder/
├── server.py              # Flask 后端服务
├── index.html             # 前端主页面
├── script.js              # 前端逻辑
├── styles.css             # 样式文件
├── system_prompt.txt      # AI 引导师系统提示词
├── favicon.svg            # 网站图标
├── 引导.mp3               # 开场引导音频
├── 梦幻背景.wav           # 背景音乐
├── requirements.txt       # Python 依赖
├── Dockerfile             # Docker 构建文件
├── .dockerignore          # Docker 忽略文件
├── build-and-push.sh      # 镜像构建脚本
└── README.md              # 项目文档
```

## 视频生成工作流

1. 用户保存梦境 → 触发视频生成请求
2. 后端调用 MiniMax 视频生成 API，获取 `task_id`
3. 前端每 30 秒轮询一次视频状态
4. 视频生成完成后（约 30-60 秒）自动下载并保存
5. 用户在梦境列表中查看视频

## 环境变量

```bash
# 服务端口（可选，默认 5000）
PORT=8896

# MiniMax API Key（运行时由用户输入，无需配置）
# MINIMAX_API_KEY=your_api_key_here
```

## 技术亮点

### 1. 会话管理
- 使用 Flask Session 管理用户 API Key
- 基于 API Key 哈希生成唯一的梦境数据文件
- 支持多用户隔离存储

### 2. 视频生成
- 图生视频（I2V）技术
- 轮询机制确保视频下载成功
- 视频转 Base64 存储，无需额外文件服务器

### 3. 前端优化
- 纯前端实现，无需构建
- 实时进度显示（已用时间统计）
- 自动刷新梦境列表

### 4. Docker 优化
- 多阶段构建（使用清华镜像源加速）
- 自动打标签（时间戳 + latest）
- 推送到 Harbor 私有仓库

## 部署到 Bedrock

如果使用 Bedrock 平台部署：

```yaml
# Bedrock 配置示例
image: txharbor.xaminim.com/minimax-pub/bedrock/minimax-dream:latest
port: 8896
target_port: 8896
path: /
```

访问路径：`https://your-domain/dreamrecorder`

## 注意事项

### API 使用
- 请确保您的 MiniMax API Key 有足够的额度
- 视频生成会消耗较多额度（约 0.5-1 元/次）
- 建议在生产环境设置速率限制

### 数据存储
- 梦境数据保存在 `dreams_{session_id}.json` 文件中
- 视频以 Base64 存储，单个梦境文件可能较大（5-10MB）
- 建议定期清理旧梦境或使用外部存储

### 性能优化
- 视频生成采用异步轮询，不会阻塞用户操作
- 首次检查延迟 30 秒，之后每 30 秒检查一次
- 最多轮询 20 次（总时长约 10 分钟）

## 开发指南

### 本地开发

```bash
# 克隆仓库
git clone https://github.com/MiniMax-OpenPlatform/DreamRecorder.git
cd DreamRecorder

# 安装依赖
pip install -r requirements.txt

# 启动开发服务器
python server.py
```

### 构建 Docker 镜像

```bash
# 构建镜像
./build-and-push.sh

# 或手动构建
docker build -t dream-recorder .
```

### 调试

服务器会输出详细的调试日志：

```
[DEBUG] 收到消息数量: 3
[DEBUG] 视频生成任务已创建，task_id=xxx
[DEBUG] 查询视频状态: https://api.minimaxi.com/...
[DEBUG] MiniMax API 返回: status=Success, file_id=xxx
[DEBUG] 视频下载完成，大小=5234567 字节
```

## 许可证

MIT License

## 致谢

- [MiniMax AI](https://www.minimaxi.com/) - 提供强大的多模态 AI 能力
- [Flask](https://flask.palletsprojects.com/) - 轻量级 Web 框架

## 联系方式

- GitHub: [MiniMax-OpenPlatform](https://github.com/MiniMax-OpenPlatform)
- 官网: [MiniMax 开放平台](https://platform.minimaxi.com/)

---

**祝您有个好梦！** 🌙✨
