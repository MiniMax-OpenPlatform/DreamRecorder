let currentConversation = [];
let lastAssistantMessage = '';
let generatedImages = [];
let generatedImagePrompt = '';
let greetingAudio = null;
let responseAudio = null;

const CONVERSATION_KEY = 'conversation';

function init() {
    createParticles();
    initEventListeners();
    initBGM();

    const apiKeyScreen = document.getElementById('api-key-screen');
    const mainScreen = document.getElementById('main-screen');

    apiKeyScreen.classList.add('active');
    mainScreen.classList.remove('active');
}

function initBGM() {
    const bgm = document.getElementById('bgm');
    bgm.volume = 0.3;
    bgm.play().catch(e => {
        const playBGMOnFirstInteraction = () => {
            bgm.play().catch(e => console.error('BGM 播放失败:', e));
            document.removeEventListener('click', playBGMOnFirstInteraction);
            document.removeEventListener('keypress', playBGMOnFirstInteraction);
            document.removeEventListener('touchstart', playBGMOnFirstInteraction);
        };
        document.addEventListener('click', playBGMOnFirstInteraction);
        document.addEventListener('keypress', playBGMOnFirstInteraction);
        document.addEventListener('touchstart', playBGMOnFirstInteraction);
    });
}

function createParticles() {
    const container = document.getElementById('particle-container');
    const particleCount = 50;

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';

        const size = Math.random() * 4 + 2;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.bottom = `-${Math.random() * 100}px`;
        particle.style.animationDelay = `${Math.random() * 20}s`;
        particle.style.animationDuration = `${20 + Math.random() * 10}s`;

        if (Math.random() > 0.7) {
            particle.style.background = 'var(--particle-pink)';
        } else if (Math.random() > 0.5) {
            particle.style.background = 'var(--particle-purple)';
        }

        container.appendChild(particle);
    }
}

function initEventListeners() {
    document.getElementById('submit-key').addEventListener('click', submitApiKey);
    document.getElementById('send-message').addEventListener('click', sendMessage);
    document.getElementById('chat-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    document.getElementById('generate-image').addEventListener('click', generateImage);
    document.getElementById('clear-conversation').addEventListener('click', clearConversation);
    initCalendar();
    document.getElementById('refresh-dreams').addEventListener('click', loadDreams);
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => switchSection(btn.dataset.section));
    });
    document.querySelector('.close-modal').addEventListener('click', () => {
        document.getElementById('image-modal').classList.remove('active');
    });
    document.getElementById('save-dream').addEventListener('click', saveDream);
}

function switchSection(sectionName) {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });

    document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');
    document.getElementById(`${sectionName}-section`).classList.add('active');

    if (sectionName === 'dreams') {
        if (greetingAudio) {
            greetingAudio.pause();
            greetingAudio = null;
        }
        loadDreams();
    }
}

async function submitApiKey() {
    const apiKey = document.getElementById('api-key').value.trim();
    if (!apiKey) {
        alert('请输入 API Key');
        return;
    }

    try {
        const response = await fetch('api/set-key', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ api_key: apiKey })
        });

        const result = await response.json();

        if (result.success) {
            const apiKeyScreen = document.getElementById('api-key-screen');
            const mainScreen = document.getElementById('main-screen');

            apiKeyScreen.classList.remove('active');
            apiKeyScreen.style.display = 'none';

            mainScreen.classList.add('active');
            mainScreen.style.display = 'flex';

            loadConversation();
            playGreetingAudio();
        } else {
            alert('API Key 设置失败');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('连接服务器失败');
    }
}

async function loadConversation() {
    try {
        const response = await fetch('api/get-conversation');
        const data = await response.json();

        if (data.conversation && data.conversation.length > 0) {
            currentConversation = data.conversation;
            displayConversation();
        } else {
            const messagesContainer = document.getElementById('chat-messages');
            messagesContainer.innerHTML = `
                <div class="message assistant-message">
                    <div class="message-avatar">🌙</div>
                    <div class="message-content">
                        您好！我是您的梦境引导师。请告诉我您最近做了什么梦，即使是模糊的片段也可以。让我们一起探索您潜意识的世界。
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('加载对话历史失败:', error);
    }
}

async function saveConversation() {
    try {
        await fetch('api/save-conversation', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: currentConversation })
        });
    } catch (error) {
        console.error('保存对话历史失败:', error);
    }
}

function displayConversation() {
    const messagesContainer = document.getElementById('chat-messages');
    messagesContainer.innerHTML = '';

    currentConversation.forEach(msg => {
        addMessage(msg.role, msg.content);
    });

    if (currentConversation.length > 0) {
        lastAssistantMessage = currentConversation[currentConversation.length - 1].content;
        document.getElementById('generate-image').disabled = false;
    }
}

function clearConversation() {
    if (!confirm('确定要开始新梦境吗？当前对话将被清空。')) return;

    currentConversation = [];
    lastAssistantMessage = '';
    generatedImages = [];

    saveConversation();

    const messagesContainer = document.getElementById('chat-messages');
    messagesContainer.innerHTML = `
        <div class="message assistant-message">
            <div class="message-avatar">🌙</div>
            <div class="message-content">
                您好！我是您的梦境引导师。请告诉我您最近做了什么梦，即使是模糊的片段也可以。让我们一起探索您潜意识的世界。
            </div>
        </div>
    `;

    document.getElementById('generate-image').disabled = true;
    document.getElementById('chat-input').value = '';

    setTimeout(() => {
        playGreetingAudio();
    }, 500);
}

async function sendMessage(retryCount = 0) {
    const maxRetries = 3;
    const input = document.getElementById('chat-input');
    const message = input.value.trim();

    if (!message) return;

    if (retryCount === 0) {
        addMessage('user', message);
        input.value = '';
        currentConversation.push({ role: 'user', content: message });
        saveConversation();
    }

    const messagesContainer = document.getElementById('chat-messages');
    const loadingMsg = addMessage('assistant', '正在思考...', true);

    try {
        const response = await fetch('api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: currentConversation
            })
        });

        const data = await response.json();

        if (data.error) {
            if (retryCount < maxRetries) {
                loadingMsg.querySelector('.message-content').textContent = `连接失败，正在重试... (${retryCount + 1}/${maxRetries})`;
                setTimeout(() => sendMessage(retryCount + 1), 1000);
                return;
            } else {
                loadingMsg.querySelector('.message-content').textContent = '错误: ' + data.error;
                return;
            }
        }

        if (!data.response || data.response.trim() === '') {
            if (retryCount < maxRetries) {
                loadingMsg.querySelector('.message-content').textContent = `未收到回复，正在重试... (${retryCount + 1}/${maxRetries})`;
                setTimeout(() => sendMessage(retryCount + 1), 1000);
                return;
            } else {
                loadingMsg.querySelector('.message-content').textContent = '抱歉，服务器暂时无法响应，请稍后再试';
                return;
            }
        }

        const contentDiv = loadingMsg.querySelector('.message-content');
        contentDiv.textContent = data.response;

        lastAssistantMessage = data.response;
        currentConversation.push({ role: 'assistant', content: data.response });

        document.getElementById('generate-image').disabled = false;

        saveConversation();
        playAudio();

    } catch (error) {
        console.error('Error:', error);
        if (retryCount < maxRetries) {
            loadingMsg.querySelector('.message-content').textContent = `网络错误，正在重试... (${retryCount + 1}/${maxRetries})`;
            setTimeout(() => sendMessage(retryCount + 1), 1000);
        } else {
            loadingMsg.querySelector('.message-content').textContent = '发送失败，请检查网络连接';
        }
    }
}

function addMessage(sender, content, isLoading = false) {
    const messagesContainer = document.getElementById('chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = sender === 'user' ? '👤' : '🌙';

    const messageContent = document.createElement('div');
    messageContent.className = 'message-content';
    messageContent.textContent = isLoading ? '正在思考...' : content;

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(messageContent);

    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    return messageDiv;
}

async function generateImage() {
    if (!lastAssistantMessage) {
        alert('请先与AI对话');
        return;
    }

    // 停止正在播放的TTS语音
    if (responseAudio) {
        responseAudio.pause();
        responseAudio.src = '';
        responseAudio.oncanplaythrough = null;
        responseAudio.onerror = null;
        responseAudio.onended = null;
        responseAudio = null;
        console.log('已停止TTS语音播放');
    }

    const modal = document.getElementById('image-modal');
    const modalContainer = document.getElementById('modal-image-container');
    const saveBtn = document.getElementById('save-dream');

    modalContainer.innerHTML = '';
    modal.classList.add('active');
    saveBtn.disabled = true;
    saveBtn.textContent = '生成中...';

    try {
        const summaryMessages = [
            ...currentConversation,
            {
                role: 'user',
                content: '请根据以上完整对话，用一段简洁的文字（100字以内）描述这个梦境的核心画面，包括场景、人物、氛围、色调等视觉元素，用于生成图片。只输出描述，不要其他内容。'
            }
        ];

        const summaryResponse = await fetch('api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: summaryMessages })
        });

        const summaryData = await summaryResponse.json();
        if (summaryData.error) {
            alert('梦境分析失败: ' + summaryData.error);
            modal.classList.remove('active');
            saveBtn.disabled = false;
            saveBtn.textContent = '保存到日记';
            return;
        }

        console.log('=== 梦境总结 ===');
        console.log(summaryData.response);
        console.log('=== 结束 ===');

        const prompt = `${summaryData.response}。艺术风格，梦幻，神秘，富有想象力，高质量`;
        console.log('=== 最终生图提示词 ===');
        console.log(prompt);
        console.log('=== 结束 ===');

        const response = await fetch('api/text-to-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const data = await response.json();

        if (data.error) {
            alert('生成图片失败: ' + data.error);
            modal.classList.remove('active');
            saveBtn.disabled = false;
            saveBtn.textContent = '保存到日记';
            return;
        }

        generatedImages = data.images;
        generatedImagePrompt = summaryData.response;
        createImageParticleEffect(modalContainer, data.images[0], 0);
        saveBtn.disabled = false;
        saveBtn.textContent = '保存到日记';

    } catch (error) {
        console.error('Error:', error);
        alert('生成图片失败');
        modal.classList.remove('active');
        saveBtn.disabled = false;
        saveBtn.textContent = '保存到日记';
    }
}

async function playAudio() {
    if (!lastAssistantMessage) {
        return;
    }

    console.log('Auto-playing audio for AI response...');

    if (responseAudio) {
        responseAudio.pause();
        responseAudio.src = '';
        responseAudio.oncanplaythrough = null;
        responseAudio.onerror = null;
        responseAudio.onended = null;
        responseAudio = null;
    }

    try {
        const response = await fetch('api/text-to-audio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: lastAssistantMessage })
        });

        const data = await response.json();

        if (data.error) {
            console.error('语音生成失败:', data.error);
            return;
        }

        let audioChunks = [];
        if (data.audio_chunks && data.audio_chunks.length > 0) {
            audioChunks = data.audio_chunks;
        }

        if (audioChunks.length === 0) {
            console.warn('未收到音频数据');
            return;
        }

        console.log('Received', audioChunks.length, 'audio chunks');

        let combinedHex = '';
        for (const hexChunk of audioChunks) {
            combinedHex += hexChunk;
        }

        console.log('Combined hex length:', combinedHex.length);

        try {
            const audioData = new Uint8Array(
                combinedHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16))
            );
            const blob = new Blob([audioData], { type: 'audio/wav' });
            const audioUrl = URL.createObjectURL(blob);

            console.log('Audio blob size:', blob.size);

            responseAudio = new Audio(audioUrl);
            responseAudio.oncanplaythrough = () => {
                console.log('Audio can play through');
            };
            responseAudio.onerror = (e) => {
                console.error('Audio error:', e);
            };

            await responseAudio.play();
            console.log('Audio playing');

            await new Promise(resolve => {
                responseAudio.onended = () => {
                    URL.revokeObjectURL(audioUrl);
                    responseAudio = null;
                    resolve();
                };
            });

            console.log('Audio ended');
        } catch (e) {
            console.error('Error creating or playing audio:', e);
        }

    } catch (error) {
        console.error('Error:', error);
    }
}

let currentCalendarDate = new Date();
let selectedCalendarDate = null;

function initCalendar() {
    const trigger = document.getElementById('calendar-trigger');
    const dropdown = document.getElementById('calendar-dropdown');
    const prevBtn = document.getElementById('prev-month');
    const nextBtn = document.getElementById('next-month');

    trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('active');
        renderCalendar();
    });

    prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
        renderCalendar();
    });

    nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
        renderCalendar();
    });

    document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target) && !trigger.contains(e.target)) {
            dropdown.classList.remove('active');
        }
    });
}

function renderCalendar() {
    const monthYearEl = document.getElementById('calendar-month-year');
    const daysEl = document.getElementById('calendar-days');
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();

    const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月',
                        '七月', '八月', '九月', '十月', '十一月', '十二月'];
    monthYearEl.textContent = `${year}年 ${monthNames[month]}`;

    daysEl.innerHTML = '';

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    for (let i = 0; i < 42; i++) {
        const date = new Date(startDate);
        date.setDate(date.getDate() + i);

        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day';
        dayEl.textContent = date.getDate();

        if (date.getMonth() !== month) {
            dayEl.classList.add('other-month');
        }

        const today = new Date();
        if (date.toDateString() === today.toDateString()) {
            dayEl.classList.add('today');
        }

        if (selectedCalendarDate && date.toDateString() === selectedCalendarDate.toDateString()) {
            dayEl.classList.add('selected');
        }

        dayEl.addEventListener('click', (e) => {
            e.stopPropagation();
            selectedCalendarDate = new Date(date);
            const dateStr = `${selectedCalendarDate.getFullYear()}-${String(selectedCalendarDate.getMonth() + 1).padStart(2, '0')}-${String(selectedCalendarDate.getDate()).padStart(2, '0')}`;
            document.getElementById('calendar-display').textContent = `${selectedCalendarDate.getFullYear()}年${selectedCalendarDate.getMonth() + 1}月${selectedCalendarDate.getDate()}日`;
            document.getElementById('calendar-dropdown').classList.remove('active');
            navigateToDate(dateStr);
        });

        daysEl.appendChild(dayEl);
    }
}

function playGreetingAudio() {
    if (greetingAudio) {
        greetingAudio.pause();
        greetingAudio.src = '';
        greetingAudio.oncanplaythrough = null;
        greetingAudio.onerror = null;
        greetingAudio.onended = null;
        greetingAudio = null;
    }
    greetingAudio = new Audio('引导.mp3');
    greetingAudio.play().catch(e => console.error('开场语音播放失败:', e));
}

async function saveDream() {
    if (!lastAssistantMessage || generatedImages.length === 0) {
        alert('缺少必要数据');
        return;
    }

    const formattedConversation = currentConversation.map(msg => {
        const speaker = msg.role === 'user' ? '(你)' : '(引导师)';
        return `${speaker}${msg.content}`;
    }).join('\n\n');

    try {
        const response = await fetch('api/save-dream', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                dream_text: formattedConversation,
                generated_image: generatedImages[0]
            })
        });

        const data = await response.json();

        if (data.success) {
            const dreamIndex = data.dream_id;

            // 提示用户梦境已保存，视频生成中
            alert('梦境已保存！视频生成中，稍后在梦境视频中查看');

            // 触发视频生成（异步，不阻塞）
            generateDreamVideo(dreamIndex, generatedImages[0], generatedImagePrompt);

            document.getElementById('image-modal').classList.remove('active');
            generatedImages = [];
            generatedImagePrompt = '';
            document.getElementById('save-dream').disabled = true;
            document.getElementById('save-dream').textContent = '保存到日记';
        } else {
            alert('保存失败');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('保存失败');
    }
}

async function loadDreams() {
    const dreamsList = document.getElementById('dreams-list');
    dreamsList.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">加载中...</p>';

    try {
        const response = await fetch('api/get-dreams');
        const data = await response.json();

        if (data.dreams && data.dreams.length > 0) {
            dreamsList.innerHTML = '';

            data.dreams.reverse().forEach((dream, index) => {
                const date = new Date(dream.timestamp);
                const formattedDate = date.toLocaleString('zh-CN', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                });

                const dreamItem = document.createElement('div');
                dreamItem.style.marginBottom = '1.5rem';

                const particleContainer = document.createElement('div');
                particleContainer.className = 'dream-particle-container';
                particleContainer.style.height = '300px';
                particleContainer.style.marginBottom = '0.8rem';
                dreamItem.appendChild(particleContainer);

                const dateBtn = document.createElement('button');
                dateBtn.textContent = formattedDate + ' （点击查看详情）';
                dateBtn.style.cssText = 'width: 100%; text-align: left; padding: 0.6rem; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; color: var(--text-primary); cursor: pointer; font-size: 1em; font-weight: bold;';
                dreamItem.appendChild(dateBtn);

                const detailsSection = document.createElement('div');
                detailsSection.style.cssText = 'margin-top: 0.8rem; padding: 1rem; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; display: none;';
                dreamItem.appendChild(detailsSection);

                const textDiv = document.createElement('div');
                textDiv.style.cssText = 'color: var(--text-secondary); line-height: 1.6; white-space: pre-wrap; margin-bottom: 1rem;';
                textDiv.textContent = dream.dream_text;
                detailsSection.appendChild(textDiv);

                // 视频显示
                if (dream.video_base64) {
                    const videoContainer = document.createElement('div');
                    videoContainer.style.cssText = 'margin-bottom: 1rem;';

                    const videoTitle = document.createElement('div');
                    videoTitle.textContent = '梦境视频';
                    videoTitle.style.cssText = 'color: var(--text-primary); font-weight: bold; margin-bottom: 0.5rem; font-size: 1.1em;';
                    videoContainer.appendChild(videoTitle);

                    const video = document.createElement('video');
                    video.controls = true;
                    video.style.cssText = 'width: 100%; max-width: 800px; border-radius: 8px; display: block;';
                    video.src = `data:video/mp4;base64,${dream.video_base64}`;
                    videoContainer.appendChild(video);

                    detailsSection.appendChild(videoContainer);
                } else if (dream.video_status === 'processing') {
                    const videoStatus = document.createElement('div');
                    videoStatus.style.cssText = 'color: var(--text-secondary); margin-bottom: 1rem; font-style: italic;';
                    videoStatus.textContent = '✨ 梦境视频生成中...';
                    detailsSection.appendChild(videoStatus);
                }

                const deleteBtn = document.createElement('button');
                deleteBtn.textContent = '删除';
                deleteBtn.style.cssText = 'padding: 0.4rem 1rem; background: rgba(255,100,100,0.2); color: #ff6b6b; border: 1px solid rgba(255,100,100,0.3); border-radius: 6px; cursor: pointer; font-size: 0.85em;';
                const realIndex = data.dreams.length - 1 - index;
                deleteBtn.addEventListener('click', () => deleteDream(realIndex, dreamItem));
                detailsSection.appendChild(deleteBtn);

                dateBtn.addEventListener('click', () => {
                    const isVisible = detailsSection.style.display !== 'none';
                    detailsSection.style.display = isVisible ? 'none' : 'block';
                    dateBtn.textContent = isVisible ? formattedDate + ' （点击查看详情）' : formattedDate + ' （点击收起）';
                });

                dreamsList.appendChild(dreamItem);

                setTimeout(() => {
                    createImageParticleEffect(particleContainer, dream.generated_image, index);
                }, 100);
            });
        } else {
            dreamsList.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">暂无梦境记录</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        dreamsList.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">加载失败</p>';
    }
}

async function deleteDream(dreamId, cardElement) {
    if (!confirm('确定要删除这条梦境记录吗？')) return;

    try {
        const response = await fetch('api/delete-dream', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dream_id: dreamId })
        });

        const data = await response.json();
        if (data.success) {
            cardElement.remove();
        } else {
            alert('删除失败: ' + (data.error || '未知错误'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('删除失败');
    }
}

function navigateToDate(selectedDate) {
    if (!selectedDate) return;

    const selectedDateObj = new Date(selectedDate);
    const selectedYear = selectedDateObj.getFullYear();
    const selectedMonth = selectedDateObj.getMonth() + 1;
    const selectedDay = selectedDateObj.getDate();

    const dreamsList = document.getElementById('dreams-list');
    const dreamItems = dreamsList.querySelectorAll('div > div');

    for (let item of dreamItems) {
        const dateBtn = item.querySelector('button');
        if (!dateBtn) continue;

        const dateText = dateBtn.textContent;
        if (dateText.includes(`${selectedYear}年`) &&
            dateText.includes(`${selectedMonth}月`) &&
            dateText.includes(`${selectedDay}日`)) {
            item.scrollIntoView({ behavior: 'smooth', block: 'center' });
            dateBtn.click();
            return;
        }
    }

    alert('未找到该日期的梦境记录');
}

function extractColorsFromImage(imageBase64) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = function() {
            try {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                canvas.width = 50;
                canvas.height = 50;
                ctx.drawImage(img, 0, 0, 50, 50);

                const imageData = ctx.getImageData(0, 0, 50, 50);
                const pixels = imageData.data;

                const colorMap = {};

                for (let i = 0; i < pixels.length; i += 4) {
                    const r = pixels[i];
                    const g = pixels[i + 1];
                    const b = pixels[i + 2];

                    if (r + g + b < 50) continue;

                    const key = `${Math.floor(r/30)*30},${Math.floor(g/30)*30},${Math.floor(b/30)*30}`;
                    colorMap[key] = (colorMap[key] || 0) + 1;
                }

                const sortedColors = Object.entries(colorMap)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 7)
                    .map(([color]) => {
                        const [r, g, b] = color.split(',').map(Number);
                        return `rgba(${r}, ${g}, ${b}, ${0.5 + Math.random() * 0.3})`;
                    });

                resolve(sortedColors.length > 0 ? sortedColors : [
                    'rgba(107, 142, 107, 0.7)',
                    'rgba(143, 175, 143, 0.6)',
                    'rgba(255, 150, 180, 0.6)'
                ]);
            } catch (e) {
                console.error('Color extraction error:', e);
                resolve([
                    'rgba(107, 142, 107, 0.7)',
                    'rgba(143, 175, 143, 0.6)',
                    'rgba(255, 150, 180, 0.6)'
                ]);
            }
        };
        img.onerror = function() {
            console.error('Image load error');
            resolve([
                'rgba(107, 142, 107, 0.7)',
                'rgba(143, 175, 143, 0.6)',
                'rgba(255, 150, 180, 0.6)'
            ]);
        };
        img.src = `data:image/jpeg;base64,${imageBase64}`;
    });
}

function createParticleEffect(container, imageBase64 = null, seed = 0) {
    const canvas = document.createElement('canvas');
    canvas.className = 'dream-particle-canvas';
    container.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    canvas.width = container.offsetWidth;
    canvas.height = 200;

    const particleCount = 150;
    const particles = [];
    let mouseX = -1000;
    let mouseY = -1000;

    const defaultColors = [
        'rgba(107, 142, 107, 0.8)',
        'rgba(143, 175, 143, 0.7)',
        'rgba(255, 150, 180, 0.7)',
        'rgba(180, 140, 200, 0.7)',
        'rgba(150, 180, 255, 0.7)',
        'rgba(200, 220, 180, 0.6)',
        'rgba(255, 200, 150, 0.6)'
    ];

    let colors = defaultColors;

    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        mouseX = e.clientX - rect.left;
        mouseY = e.clientY - rect.top;
    });

    canvas.addEventListener('mouseleave', () => {
        mouseX = -1000;
        mouseY = -1000;
    });

    if (imageBase64) {
        extractColorsFromImage(imageBase64).then(extractedColors => {
            colors = extractedColors;
            initParticles();
        });
    } else {
        initParticles();
    }

    function initParticles() {
        for (let i = 0; i < particleCount; i++) {
            const depth = Math.random();
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.random() * canvas.width * 0.4;
            const centerX = canvas.width / 2;
            const centerY = canvas.height / 2;

            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle) * radius;
            const z = depth;

            particles.push({
                originalX: x,
                originalY: y,
                x: x,
                y: y,
                z: z,
                targetX: x,
                targetY: y,
                size: (1 - depth) * 5 + 1,
                color: colors[Math.floor(Math.random() * colors.length)],
                speedX: (Math.random() - 0.5) * 0.4,
                speedY: (Math.random() - 0.5) * 0.4,
                opacity: 0.2 + depth * 0.6,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.01,
                pulseSpeed: Math.random() * 0.02 + 0.01,
                pulsePhase: Math.random() * Math.PI * 2
            });
        }
        animate();
    }

    function animate() {
        ctx.fillStyle = 'rgba(42, 30, 63, 0.15)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        particles.forEach((particle, index) => {
            particle.rotation += particle.rotationSpeed;
            particle.pulsePhase += particle.pulseSpeed;

            const perspective = 500;
            const scale = perspective / (perspective + particle.z * perspective);
            const pulseScale = 1 + Math.sin(particle.pulsePhase) * 0.2;

            const dx = mouseX - particle.x;
            const dy = mouseY - particle.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < 100) {
                const force = (100 - distance) / 100;
                particle.targetX = particle.originalX - dx * force * 0.3;
                particle.targetY = particle.originalY - dy * force * 0.3;
            } else {
                particle.targetX = particle.originalX;
                particle.targetY = particle.originalY;
            }

            particle.x += (particle.targetX - particle.x) * 0.05;
            particle.y += (particle.targetY - particle.y) * 0.05;

            particle.x += Math.cos(particle.rotation) * particle.speedX;
            particle.y += Math.sin(particle.rotation) * particle.speedY;

            const displayX = particle.x + Math.sin(particle.pulsePhase) * 0.3;
            const displayY = particle.y + Math.cos(particle.pulsePhase) * 0.3;

            const radius = particle.size * scale * pulseScale;

            const gradient = ctx.createRadialGradient(
                displayX, displayY, 0,
                displayX, displayY, radius * 4
            );

            const rgb = particle.color.match(/\d+/g);
            gradient.addColorStop(0, particle.color);
            gradient.addColorStop(0.3, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${particle.opacity})`);
            gradient.addColorStop(0.6, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${particle.opacity * 0.3})`);
            gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.fillStyle = gradient;
            ctx.globalAlpha = 1;
            ctx.fillRect(
                displayX - radius * 2,
                displayY - radius * 2,
                radius * 4,
                radius * 4
            );

            if (index % 8 === 0 && index < particles.length - 10) {
                ctx.beginPath();
                const nextParticle = particles[index + 10];
                const nextScale = perspective / (perspective + nextParticle.z * perspective);

                ctx.strokeStyle = `rgba(255, 255, 255, 0.08)`;
                ctx.globalAlpha = (particle.opacity + nextParticle.opacity) * 0.2;
                ctx.lineWidth = 0.5;
                ctx.moveTo(displayX, displayY);

                const nextX = nextParticle.x + Math.sin(nextParticle.pulsePhase) * 0.3;
                const nextY = nextParticle.y + Math.cos(nextParticle.pulsePhase) * 0.3;

                ctx.lineTo(nextX, nextY);
                ctx.stroke();
            }
        });

        ctx.globalAlpha = 1;
        requestAnimationFrame(animate);
    }

    return canvas;
}

function createImageParticleEffect(container, imageBase64, seed = 0) {
    const canvas = document.createElement('canvas');
    canvas.className = 'dream-particle-canvas';
    container.appendChild(canvas);

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    canvas.width = container.offsetWidth;
    canvas.height = container.offsetHeight || 300;

    let particles = [];
    let particleInitialPositions = [];
    let particleColors = [];
    let width = canvas.width;
    let height = canvas.height;
    let particleCount;
    let mouseX = -1, mouseY = -1;
    let mouseRadius = 80;
    let repelForce = 3;
    let healingFactor = 0.002;
    let animationId;
    let currentImage = null;
    let frameCounter = 0;

    const MIN_DIMENSION = 300;
    const MAX_DIMENSION = 800;

    const obj = {
        particleDensity: 40,
        effectRadius: 80,
        forceStrength: 3,
        healingFactor: 30,
    };

    function processImage(image, resetState = true) {
        if (resetState) {
            currentImage = image;
        }

        if (animationId) {
            cancelAnimationFrame(animationId);
        }

        const resizedCanvas = resizeImage(image);
        width = canvas.width = resizedCanvas.width;
        height = canvas.height = resizedCanvas.height;

        ctx.drawImage(resizedCanvas, 0, 0);

        const imageData = ctx.getImageData(0, 0, width, height);
        const pixels = new Uint32Array(imageData.data.buffer);

        particleCount = Math.floor((width * height * obj.particleDensity / 100)) * 1.2;
        console.log(`Creating ${particleCount} particles`);

        particles = new Float32Array(particleCount * 4);
        particleInitialPositions = new Float32Array(particleCount * 2);
        particleColors = new Uint32Array(particleCount);

        for (let i = 0; i < particleCount; i++) {
            const idx = i * 4;
            const posIdx = i * 2;

            const x = Math.random() * width;
            const y = Math.random() * height;

            particles[idx] = x;
            particles[idx + 1] = y;
            particles[idx + 2] = 0;
            particles[idx + 3] = 0;

            particleInitialPositions[posIdx] = x;
            particleInitialPositions[posIdx + 1] = y;

            const pixelX = Math.min(Math.floor(x), width - 1);
            const pixelY = Math.min(Math.floor(y), height - 1);
            const pixelIndex = pixelY * width + pixelX;

            particleColors[i] = pixels[pixelIndex];
        }

        animate();
    }

    function animate() {
        mouseRadius = obj.effectRadius + (Math.sin(frameCounter / 20) / 4 * obj.effectRadius);
        repelForce = obj.forceStrength;
        healingFactor = obj.healingFactor / 1000;

        const radiusSq = mouseRadius * mouseRadius;
        const imageData = ctx.createImageData(width, height);
        const data = new Uint32Array(imageData.data.buffer);
        data.fill(0);

        for (let i = 0; i < particleCount; i++) {
            const idx = i * 4;
            const posIdx = i * 2;

            const px = particles[idx];
            const py = particles[idx + 1];
            const initialX = particleInitialPositions[posIdx];
            const initialY = particleInitialPositions[posIdx + 1];

            if (mouseX >= 0 && mouseY >= 0) {
                const dx = px - mouseX;
                const dy = py - mouseY;
                const distanceSq = dx * dx + dy * dy;

                if (distanceSq < radiusSq && distanceSq > 0) {
                    const distance = Math.sqrt(distanceSq);
                    const effectStrength = (1 - distance / mouseRadius) * repelForce;
                    particles[idx + 2] += (dx / distance) * effectStrength;
                    particles[idx + 3] += (dy / distance) * effectStrength;
                }
            }

            particles[idx + 2] += (initialX - px) * healingFactor;
            particles[idx + 3] += (initialY - py) * healingFactor;

            particles[idx] += particles[idx + 2];
            particles[idx + 1] += particles[idx + 3];

            particles[idx + 2] *= 0.92;
            particles[idx + 3] *= 0.92;

            if (particles[idx] < 0) {
                particles[idx] = 0;
                particles[idx + 2] *= -0.5;
            } else if (particles[idx] >= width) {
                particles[idx] = width - 1;
                particles[idx + 2] *= -0.5;
            }

            if (particles[idx + 1] < 0) {
                particles[idx + 1] = 0;
                particles[idx + 3] *= -0.5;
            } else if (particles[idx + 1] >= height) {
                particles[idx + 1] = height - 1;
                particles[idx + 3] *= -0.5;
            }

            const x = Math.round(particles[idx]);
            const y = Math.round(particles[idx + 1]);
            const pixelIndex = y * width + x;

            data[pixelIndex] = particleColors[i];
        }

        ctx.putImageData(imageData, 0, 0);

        frameCounter++;
        animationId = requestAnimationFrame(animate);
    }

    function resizeImage(image) {
        const tempCanvas = document.createElement('canvas');
        const aspectRatio = image.width / image.height;

        let newWidth = image.width;
        let newHeight = image.height;

        if (newWidth < MIN_DIMENSION || newHeight < MIN_DIMENSION) {
            if (aspectRatio > 1) {
                if (newHeight < MIN_DIMENSION) {
                    newHeight = MIN_DIMENSION;
                    newWidth = Math.round(MIN_DIMENSION * aspectRatio);
                }
            } else {
                if (newWidth < MIN_DIMENSION) {
                    newWidth = MIN_DIMENSION;
                    newHeight = Math.round(MIN_DIMENSION / aspectRatio);
                }
            }
        }

        if (newWidth > MAX_DIMENSION || newHeight > MAX_DIMENSION) {
            if (aspectRatio > 1) {
                if (newWidth > MAX_DIMENSION) {
                    newWidth = MAX_DIMENSION;
                    newHeight = Math.round(MAX_DIMENSION / aspectRatio);
                }
            } else {
                if (newHeight > MAX_DIMENSION) {
                    newHeight = MAX_DIMENSION;
                    newWidth = Math.round(MAX_DIMENSION / aspectRatio);
                }
            }
        }

        tempCanvas.width = newWidth;
        tempCanvas.height = newHeight;

        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.drawImage(image, 0, 0, newWidth, newHeight);

        return tempCanvas;
    }

    function updateMousePosition(e) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = width / rect.width;
        const scaleY = height / rect.height;
        mouseX = (e.clientX - rect.left) * scaleX;
        mouseY = (e.clientY - rect.top) * scaleY;
    }

    function handleStart(e) {
        e.preventDefault();
        const touch = e.type === 'touchstart' ? e.touches[0] : e;
        updateMousePosition(touch);
    }

    function handleMove(e) {
        e.preventDefault();
        const touch = e.type === 'touchmove' ? e.touches[0] : e;
        updateMousePosition(touch);
    }

    function handleEnd(e) {
        e.preventDefault();
        mouseX = -1;
        mouseY = -1;
    }

    canvas.addEventListener('mousedown', handleStart, { passive: false });
    canvas.addEventListener('mousemove', handleMove, { passive: false });
    canvas.addEventListener('mouseup', handleEnd, { passive: false });
    canvas.addEventListener('mouseleave', handleEnd, { passive: false });
    canvas.addEventListener('touchstart', handleStart, { passive: false });
    canvas.addEventListener('touchmove', handleMove, { passive: false });
    canvas.addEventListener('touchend', handleEnd, { passive: false });
    canvas.addEventListener('touchcancel', handleEnd, { passive: false });

    const img = new Image();
    img.onload = () => processImage(img);
    img.src = `data:image/jpeg;base64,${imageBase64}`;

    return canvas;
}

// 视频生成相关函数
async function generateDreamVideo(dreamIndex, imageBase64, prompt) {
    try {
        console.log(`[视频生成] 开始为梦境 ${dreamIndex} 生成视频`);

        const response = await fetch('api/generate-video', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                image_base64: imageBase64,
                prompt: prompt,
                dream_index: dreamIndex
            })
        });

        const data = await response.json();

        if (data.success && data.task_id) {
            console.log(`[视频生成] 任务已创建，task_id=${data.task_id}`);
            console.log(`[视频生成] 视频将在后台生成，完成后自动保存到梦境记录`);

            // 开始轮询检查状态（用于更新UI显示进度）
            pollVideoStatus(data.task_id, dreamIndex);
        } else {
            console.error('[视频生成] 创建任务失败:', data.error);
        }
    } catch (error) {
        console.error('[视频生成] 失败:', error);
    }
}

async function pollVideoStatus(taskId, dreamIndex) {
    const maxAttempts = 20; // 最多轮询20次（30秒 × 20 = 10分钟）
    let attempts = 0;
    const startTime = Date.now(); // 记录开始时间

    const formatElapsedTime = (milliseconds) => {
        const seconds = Math.floor(milliseconds / 1000);
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        if (minutes > 0) {
            return `${minutes}分${remainingSeconds}秒`;
        } else {
            return `${seconds}秒`;
        }
    };

    const checkStatus = async () => {
        try {
            attempts++;
            const elapsed = Date.now() - startTime;
            const elapsedStr = formatElapsedTime(elapsed);

            console.log(`[视频状态] 检查第 ${attempts} 次，已用时 ${elapsedStr}，task_id=${taskId}`);

            const response = await fetch('api/check-video-status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    task_id: taskId,
                    dream_index: dreamIndex
                })
            });

            const data = await response.json();

            if (data.status === 'Success') {
                const totalElapsed = formatElapsedTime(Date.now() - startTime);
                console.log(`✅ [视频状态] 视频生成成功！总用时 ${totalElapsed}`);

                // 刷新梦境列表以显示新视频
                if (typeof loadDreams === 'function') {
                    loadDreams();
                }
                return;
            } else if (data.status === 'Failed') {
                const totalElapsed = formatElapsedTime(Date.now() - startTime);
                console.error(`❌ [视频状态] 视频生成失败，总用时 ${totalElapsed}`);
                return;
            } else if (data.status === 'Processing' || data.status === 'processing') {
                console.log(`⏳ [视频状态] 视频生成中...`);
                // 继续轮询
                if (attempts < maxAttempts) {
                    setTimeout(checkStatus, 30000); // 30秒后再次检查
                } else {
                    console.log(`⏰ [视频状态] 达到最大轮询次数（${formatElapsedTime(Date.now() - startTime)}），停止检查。视频将在后台继续生成。`);
                }
            }
        } catch (error) {
            console.error('[视频状态] 检查失败:', error);
            // 出错后继续轮询
            if (attempts < maxAttempts) {
                setTimeout(checkStatus, 30000); // 30秒后重试
            }
        }
    };

    // 首次检查延迟30秒
    setTimeout(checkStatus, 30000);
}

window.addEventListener('DOMContentLoaded', init);
