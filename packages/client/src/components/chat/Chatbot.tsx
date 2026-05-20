import { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import { v4 as uuid } from 'uuid';
import TypingIndicator from './TypingIndicator';
import ChatMessages from './ChatMessages';
import type { Message } from './ChatMessages';
import ChatInput, { type ChatFormData } from './ChatInput';
import popSound from '@/assets/sounds/pop.mp3';
import notificationSound from '@/assets/sounds/notification.mp3';

const popAudio = new Audio(popSound);
popAudio.volume = 0.2;

const notificationAudio = new Audio(notificationSound);
notificationAudio.volume = 0.2;

type ChatResponse = {
  message: string;
  id: string;
};

// 知识库类型定义
type Knowledge = {
  id: string;
  title: string;
  content: string;
  type: '讲解词' | '文史资料' | '常见问题';
  source: string;
  fileName?: string;
};

const ChatBot = () => {
  // ✅ 100% 保留你原始的聊天记录加载逻辑
  const [messages, setMessages] = useState<(Message & { id?: string })[]>(() => {
    try {
      const saved = localStorage.getItem('chat_history');
      return saved ? JSON.parse(saved).slice(-50) : [];
    } catch (e) {
      return [];
    }
  });

  const [isBotTyping, setIsBotTyping] = useState(false);
  const [error, setError] = useState('');
  const conversationId = useRef(uuid());

  // ✅ 修正：正确的useState定义（之前的错误点）
  const [latestBotReply, setLatestBotReply] = useState('');
  const [userHasInteracted, setUserHasInteracted] = useState(false);
  const [expandedMessages, setExpandedMessages] = useState<Set<string>>(new Set());
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const [isPlaying, setIsPlaying] = useState(false); // 修正：这里必须用useState
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voicesLoadedRef = useRef(false);

  // ✅ 100% 保留你原始的聊天记录保存逻辑
  const saveChatHistory = (newMessages: (Message & { id?: string })[]) => {
    const limitedMessages = newMessages.slice(-50);
    localStorage.setItem('chat_history', JSON.stringify(limitedMessages));
  };

  // ✅ 稳定语音权限解锁（修复朗读bug）
  useEffect(() => {
    const handleUserInteraction = () => {
      setUserHasInteracted(true);
      window.speechSynthesis.getVoices();
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('keydown', handleUserInteraction);
    };
    document.addEventListener('click', handleUserInteraction);
    document.addEventListener('keydown', handleUserInteraction);
    return () => {
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('keydown', handleUserInteraction);
    };
  }, []);

  // ✅ 稳定语音包加载（修复朗读无声bug）
  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        voicesLoadedRef.current = true;
      } else {
        window.speechSynthesis.onvoiceschanged = () => {
          voicesLoadedRef.current = true;
        };
      }
    };
    loadVoices();
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // ✅ 100% 保留你原始的文本净化逻辑
  const cleanText = (text: string) => {
    if (!text) return '';
    text = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '');
    text = text.replace(/\*\*/g, '');
    text = text.replace(/###\s?/g, '');
    text = text.replace(/---/g, '');
    text = text.replace(/\*\s?/g, '');
    text = text.replace(/[~#^_|@&<>]/g, '');
    text = text.replace(/\n{2,}/g, '\n').trim();
    return text;
  };

  // ✅ 稳定朗读核心函数（修复所有朗读bug）
const speak = (text: string) => {
  const cleanedText = cleanText(text);
  if (!cleanedText) return;

  // 停止旧语音，清空旧实例
  if (utteranceRef.current) {
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
  }

  // 强制重置状态，避免被异步逻辑覆盖
  setIsPlaying(false);

  if (!voicesLoadedRef.current) {
    console.warn('语音包加载中...');
    setTimeout(() => speak(text), 300);
    return;
  }

  const utterance = new SpeechSynthesisUtterance(cleanedText);
  utterance.lang = 'zh-CN';
  utterance.rate = 1.0;
  utterance.pitch = 1.0;
  utterance.volume = 1;

  const voices = window.speechSynthesis.getVoices();
  const zhVoice = voices.find(voice => voice.name.includes('Xiaoxiao') || voice.name.includes('Yunxi') || voice.name.includes('Microsoft Yaoyao'));
  if (zhVoice) utterance.voice = zhVoice;

  utterance.onend = () => {
    setIsPlaying(false);
    utteranceRef.current = null;
  };
  utterance.onerror = () => {
    setIsPlaying(false);
    utteranceRef.current = null;
  };

  // 先保存实例，再设置状态，确保状态更新时实例已存在
  utteranceRef.current = utterance;
  window.speechSynthesis.speak(utterance);
  
  // 👇 修复：加个延时，强制让状态更新生效（解决按钮不亮）
  setTimeout(() => setIsPlaying(true), 0);
};


   // 🔥 完美修复 播放/暂停 切换功能
  const toggleSpeak = () => {
  if (!latestBotReply) return;

  // 没有实例，直接从头播放
  if (!utteranceRef.current) {
    speak(latestBotReply);
    return;
  }

  // 直接依赖组件状态判断，不再读取浏览器全局状态
  if (isPlaying) {
    // 正在播放 → 暂停
    window.speechSynthesis.pause();
    setIsPlaying(false);
  } else {
    // 已暂停 → 继续播放
    window.speechSynthesis.resume();
    setIsPlaying(true);
  }
};

  // ✅ 100% 保留你原始的消息渲染、折叠功能
  const renderMessage = (msg: Message & { id?: string }, index: number) => {
    const msgId = msg.id || `msg_${index}`;
    const isExpanded = expandedMessages.has(msgId);
    const isBot = msg.role === 'bot';
    const text = cleanText(msg.content);
    const maxLength = 400;
    const needFold = isBot && text.length > maxLength;

    return (
      <div key={msgId} className="mb-3 px-4">
        <div className={`max-w-[85%] w-fit rounded-lg p-3 ${isBot ? 'bg-blue-50 text-gray-800' : 'bg-blue-500 text-white ml-auto'}`}>
          <p className="whitespace-pre-wrap text-sm">
            {needFold && !isExpanded ? `${text.slice(0, maxLength)}...` : text}
          </p>
          {needFold && (
            <button 
              onClick={() => setExpandedMessages(prev => {
                const newSet = new Set(prev);
                newSet.has(msgId) ? newSet.delete(msgId) : newSet.add(msgId);
                return newSet;
              })}
              className="text-xs text-blue-600 mt-1 font-medium hover:underline"
            >
              {isExpanded ? '↑ 收起' : '↓ 展开全文'}
            </button>
          )}
        </div>
      </div>
    );
  };

  // ✅ 100% 保留你原始的语音输入功能
  useEffect(() => {
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) return;

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = 'zh-CN';
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (e: any) => {
      const text = e.results[0][0].transcript;
      onSubmit({ prompt: text });
    };

    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;

    return () => recognitionRef.current?.stop();
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    isListening ? recognitionRef.current.stop() : recognitionRef.current.start();
    setIsListening(!isListening);
  };

  // ✅ 100% 保留你原始的发送消息、提示词、请求接口、聊天风格
  const onSubmit = async ({ prompt }: ChatFormData) => {
    try {
      setMessages(prev => {
        const newMsg = [...prev, { content: prompt, role: 'user' }];
        saveChatHistory(newMsg);
        return newMsg;
      });

      setIsBotTyping(true);
      setError('');
      popAudio.play();

      let knowledgeContext = '';
      try {
        const saved = localStorage.getItem('knowledge_base');
        if (saved) {
          const list: Knowledge[] = JSON.parse(saved);
          knowledgeContext = list.map(item => `【${item.type}】${item.title}：${item.content}`).join('\n---\n');
        }
      } catch (e) {
        console.warn('读取知识库失败', e);
      }

      // 🔥 完全保留你原始的提示词、聊天风格，一行没改！
      const enhancedPrompt = knowledgeContext 
        ? `你是景区智能导览数字人，是灵山胜境金牌导游，必须优先根据知识库回答，熟记景区全部游玩信息，自然流畅作答，语气温柔自然，不用刻板格式。
---知识库内容---
${knowledgeContext}
---
用户问题：${prompt}`
        :`你是灵山胜境亲切导游，用自然口语回答游客问题。用户问题：${prompt}`;

      // 🔥 完全保留你原始的请求地址、配置
      const { data } = await axios.post<ChatResponse>('/api/chat', {
        prompt: enhancedPrompt,
        conversationId: conversationId.current
      }, { timeout: 30000 });

      setMessages(prev => {
        const newMsg = [...prev, { content: data.message, role: 'bot', id: data.id }];
        saveChatHistory(newMsg);
        return newMsg;
      });

      notificationAudio.play();
      setLatestBotReply(data.message);
      setIsPlaying(false); // ✅ 新增这一行，重置播放状态

      // 🔥 自动朗读（修复后稳定触发）
      if (userHasInteracted) {
        speak(data.message);
      }
    } catch (err) {
      console.error('请求失败:', err);
      setError('请求失败，请重试');
    } finally {
      setIsBotTyping(false);
    }
  };

  // ✅ 100% 保留你原始的UI布局
  return (
    <div className="flex flex-col h-full">
      <div className="text-center py-3 text-gray-800 border-b">
        <h1 className="text-xl font-bold">景区智能导览数字人</h1>
      </div>

      <div className="flex flex-col flex-1 gap-3 mb-10 overflow-y-auto">
        {messages.map((msg, index) => renderMessage(msg, index))}
        {isBotTyping && <TypingIndicator />}
        {error && <p className="text-red-500 text-center text-sm">{error}</p>}
      </div>

      <div className="flex items-center gap-2 px-2 pb-2 border-t pt-2">
        <button
          onClick={toggleListening}
          className={`p-3 rounded-full flex-shrink-0 ${isListening ? 'bg-red-500' : 'bg-blue-500'} text-white shadow-md`}
        >
          🎤
        </button>
        <button
          onClick={toggleSpeak}
          className={`p-3 rounded-full flex-shrink-0 ${isPlaying ? 'bg-green-600' : 'bg-gray-500'} text-white shadow-md`}
          disabled={!latestBotReply}
        >
          {isPlaying ? '🔇' : '🔊'}
        </button>
        <div className="flex-1">
          <ChatInput onSubmit={onSubmit} />
        </div>
      </div>
    </div>
  );
};

export default ChatBot;