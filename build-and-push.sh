#!/bin/bash

set -e

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}DreamRecorder - Docker 构建${NC}"
echo -e "${GREEN}========================================${NC}"

# Harbor 镜像仓库配置
HARBOR_REGISTRY="txharbor.xaminim.com"
HARBOR_PROJECT="minimax-pub/bedrock"
HARBOR_REPO="minimax-dream"
IMAGE_NAME="dream-recorder"
FULL_IMAGE_PATH="${HARBOR_REGISTRY}/${HARBOR_PROJECT}/${HARBOR_REPO}"

# 生成时间戳标签
TIMESTAMP=$(date +%Y%m%d-%H%M%S)

echo ""
echo -e "${YELLOW}[1/5] 构建 Docker 镜像...${NC}"
# 配置代理
export proxy="http://pac-internal.xaminim.com:3129"
export https_proxy=$proxy
export http_proxy=$proxy
export ftp_proxy=$proxy
export no_proxy="localhost,127.0.0.1,*.xaminim.com,10.0.0.0/8"

sudo -E docker build \
  --build-arg http_proxy=$http_proxy \
  --build-arg https_proxy=$https_proxy \
  --build-arg no_proxy=$no_proxy \
  -t ${IMAGE_NAME}:latest -f Dockerfile .
echo -e "${GREEN}✓ 镜像构建成功${NC}"

echo ""
echo -e "${YELLOW}[2/5] 生成部署标签...${NC}"
echo -e "部署标签: ${GREEN}${TIMESTAMP}${NC}"

echo ""
echo -e "${YELLOW}[3/5] 为镜像打 Harbor 标签...${NC}"
sudo docker tag ${IMAGE_NAME}:latest ${FULL_IMAGE_PATH}:${TIMESTAMP}
sudo docker tag ${IMAGE_NAME}:latest ${FULL_IMAGE_PATH}:latest
echo -e "${GREEN}✓ 标签创建成功${NC}"

echo ""
echo -e "${YELLOW}[4/5] 检查 Harbor 登录状态...${NC}"
# 假设已经通过 docker login 登录到 Harbor

echo ""
echo -e "${YELLOW}[5/5] 推送镜像到 Harbor...${NC}"
echo "推送: ${FULL_IMAGE_PATH}:${TIMESTAMP}"
sudo docker push ${FULL_IMAGE_PATH}:${TIMESTAMP}
echo -e "${GREEN}✓ 时间戳标签推送成功${NC}"

echo "推送: ${FULL_IMAGE_PATH}:latest"
sudo docker push ${FULL_IMAGE_PATH}:latest
echo -e "${GREEN}✓ latest 标签推送成功${NC}"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Docker 镜像构建和推送完成！${NC}"
echo -e "${GREEN}========================================${NC}"

echo ""
echo -e "${YELLOW}镜像特性:${NC}"
echo "  - ✅ Flask 后端服务"
echo "  - ✅ 静态文件服务（HTML/CSS/JS）"
echo "  - ✅ MiniMax API 集成（聊天、TTS、文字生图）"
echo "  - ✅ 梦境日记存储"
echo "  - ✅ 服务端口: 8896"

echo ""
echo -e "${YELLOW}镜像标签（用于 Bedrock 部署）:${NC}"
echo -e "  - Latest:    ${GREEN}${FULL_IMAGE_PATH}:latest${NC}"
echo -e "  - Timestamp: ${GREEN}${FULL_IMAGE_PATH}:${TIMESTAMP}${NC}"

echo ""
echo -e "${YELLOW}⭐ 在 Bedrock 中使用以下镜像地址:${NC}"
echo -e "  ${GREEN}${FULL_IMAGE_PATH}:${TIMESTAMP}${NC}"

echo ""
echo -e "${YELLOW}Bedrock 配置:${NC}"
echo "  - 服务端口: 8896"
echo "  - 目的端口: 8896"
echo "  - 访问路径: /"

echo ""
echo -e "${YELLOW}环境变量配置:${NC}"
echo "  - PORT: 8896 (默认)"
echo "  - 前端访问: http://your-domain:8896/"
echo "  - API 端点: http://your-domain:8896/api/*"

echo ""
echo -e "${YELLOW}重要提示:${NC}"
echo "  - 用户需要输入自己的 MiniMax API Key"
echo "  - 梦境数据保存在容器内（建议挂载持久化卷）"
echo "  - 容器内测试: ${GREEN}curl http://localhost:8896/${NC}"
