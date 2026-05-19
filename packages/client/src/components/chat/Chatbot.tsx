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
  // ✅ 从本地存储加载历史聊天记录，最多保留50条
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

  // 语音播放相关
  const [latestBotReply, setLatestBotReply] = useState('');
  const [userHasInteracted, setUserHasInteracted] = useState(false);
  const [expandedMessages, setExpandedMessages] = useState<Set<string>>(new Set());
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // ✅ 保存聊天记录到本地（自动限制50条）
  const saveChatHistory = (newMessages: (Message & { id?: string })[]) => {
    const limitedMessages = newMessages.slice(-50);
    localStorage.setItem('chat_history', JSON.stringify(limitedMessages));
  };

  // 解除浏览器语音自动播放限制
  useEffect(() => {
    const handleUserInteraction = () => {
      setUserHasInteracted(true);
      document.removeEventListener('click', handleUserInteraction);
    };
    document.addEventListener('click', handleUserInteraction);
    return () => document.removeEventListener('click', handleUserInteraction);
  }, []);

  // 文本净化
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

  // 语音播报
  const speak = (text: string) => {
    const cleanedText = cleanText(text);
    if (!cleanedText) return;

    window.speechSynthesis.cancel();
    setIsPlaying(false);

    const utterance = new SpeechSynthesisUtterance(cleanedText);
    utterance.lang = 'zh-CN';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1;

    const voices = window.speechSynthesis.getVoices();
    const zhVoice = voices.find(voice => voice.name.includes('Xiaoxiao') || voice.name.includes('Yunxi'));
    if (zhVoice) utterance.voice = zhVoice;

    utterance.onend = () => {
      setIsPlaying(false);
      utteranceRef.current = null;
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
  };

  // 播放/暂停切换
  const toggleSpeak = () => {
    if (!utteranceRef.current && latestBotReply) {
      speak(latestBotReply);
      return;
    }

    if (isPlaying) {
      window.speechSynthesis.pause();
      setIsPlaying(false);
    } else {
      window.speechSynthesis.resume();
      setIsPlaying(true);
    }
  };

  // 消息渲染（折叠功能）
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

  // 语音输入初始化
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

  // 加载语音包
  useEffect(() => {
    window.speechSynthesis.getVoices();
  }, []);

  // 麦克风控制
  const toggleListening = () => {
    if (!recognitionRef.current) return;
    isListening ? recognitionRef.current.stop() : recognitionRef.current.start();
    setIsListening(!isListening);
  };

  // ✅ 核心：发送消息（知识库联动 + 聊天记录保存）
  const onSubmit = async ({ prompt }: ChatFormData) => {
    try {
      // 1. 保存用户消息到本地
      setMessages(prev => {
        const newMsg = [...prev, { content: prompt, role: 'user' }];
        saveChatHistory(newMsg);
        return newMsg;
      });

      setIsBotTyping(true);
      setError('');
      popAudio.play();

      // 读取知识库
      let knowledgeContext = '';
      try {
        const saved = localStorage.getItem('knowledge_base');
        if (saved) {
          const list: Knowledge[] = JSON.parse(saved);
          knowledgeContext = list.map(item => `【${item.type}】${item.title}：${item.content}`).join('\n---\n');
          console.log('知识库上下文：', knowledgeContext);
        }
      } catch (e) {
        console.warn('读取知识库失败', e);
      }

      // 构建带知识库的提示词
      const enhancedPrompt = knowledgeContext 
        ? `你是景区智能导览数字人，必须优先使用知识库回答。
---知识库内容---
${knowledgeContext}
---
用户问题：${prompt}`
        : prompt;

      // 请求接口
      const { data } = await axios.post<ChatResponse>('/api/chat', {
        prompt: enhancedPrompt,
        conversationId: conversationId.current
      }, { timeout: 30000 });

      // 2. 保存AI回复到本地
      setMessages(prev => {
        const newMsg = [...prev, { content: data.message, role: 'bot', id: data.id }];
        saveChatHistory(newMsg);
        return newMsg;
      });

      notificationAudio.play();
      setLatestBotReply(data.message);

      // 自动播报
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