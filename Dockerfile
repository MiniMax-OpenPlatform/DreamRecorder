FROM python:3.10-slim

WORKDIR /app

# 配置国内镜像源以加速构建
RUN sed -i 's/deb.debian.org/mirrors.aliyun.com/g' /etc/apt/sources.list.d/debian.sources || \
    sed -i 's/deb.debian.org/mirrors.aliyun.com/g' /etc/apt/sources.list

# 复制依赖文件
COPY requirements.txt .

# 安装 Python 依赖（使用清华镜像源）
RUN pip install --no-cache-dir -i https://pypi.tuna.tsinghua.edu.cn/simple -r requirements.txt

# 复制应用文件
COPY server.py .
COPY index.html .
COPY script.js .
COPY styles.css .
COPY favicon.svg .
COPY system_prompt.txt .
COPY 引导.mp3 .
COPY 梦幻背景.wav .

# 暴露端口
EXPOSE 8896

# 设置环境变量
ENV PORT=8896

# 启动命令
CMD ["python", "server.py"]
