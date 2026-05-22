import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';

export type Message = {
  content: string;
  role: 'user' | 'bot';
};

type Props = {
  messages: Message[];
};

const ChatMessages = ({ messages }: Props) => {
  const lastMessageRef = useRef<HTMLDivElement | null>(null);
  // ------------- 新增：朗读功能状态 -------------
  const [playingId, setPlayingId] = useState<number | null>(null); // 记录当前正在朗读的消息ID
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  let currentUtterance: SpeechSynthesisUtterance | null = null;

  // ------------- 核心修复：强制停止所有朗读（清空旧内容） -------------
  const stopAllSpeech = () => {
    if (!synth) return;
    synth.cancel(); // 关键：彻底清空朗读队列，旧内容直接作废
    currentUtterance = null;
    setPlayingId(null);
  };

  // ------------- 修复：朗读/暂停 切换（只读当前新消息，不读旧的） -------------
  const toggleSpeech = (text: string, index: number) => {
    if (!synth || !text) return;

    // 1. 正在朗读当前消息 → 暂停
    if (playingId === index) {
      synth.pause();
      setPlayingId(null);
      return;
    }

    // 2. 核心修复：无论什么情况，先停止旧朗读！杜绝读旧段落
    stopAllSpeech();

    // 3. 朗读【当前最新选中的消息】
    const utterance = new SpeechSynthesisUtterance(text);
    currentUtterance = utterance;

    // 朗读结束自动重置状态
    utterance.onend = () => {
      setPlayingId(null);
      currentUtterance = null;
    };

    synth.speak(utterance);
    setPlayingId(index);
  };

  // 页面卸载时停止朗读
  useEffect(() => {
    return () => stopAllSpeech();
  }, []);

  // 原有逻辑：自动滚动到底部
  useEffect(() => {
    lastMessageRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 原有逻辑：复制消息
  const onCopyMessage = (e: React.ClipboardEvent) => {
    const selection = window.getSelection()?.toString().trim();
    if (selection) {
      e.preventDefault();
      e.clipboardData.setData('text/plain', selection);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {messages.map((message, index) => (
        <div key={index} className="flex flex-col gap-1">
          {/* 消息气泡 */}
          <div
            onCopy={onCopyMessage}
            ref={index === messages.length - 1 ? lastMessageRef : null}
            className={`px-3 py-1 max-w-md rounded-xl ${
              message.role === 'user'
                ? 'bg-blue-600 text-white self-end'
                : 'bg-gray-100 text-black self-start'
            }`}
          >
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>

          {/* ------------- 新增：仅AI消息显示朗读按钮 ------------- */}
          {message.role === 'bot' && (
            <button
              onClick={() => toggleSpeech(message.content, index)}
              className="text-xs text-gray-500 hover:text-blue-600 self-start ml-2"
            >
              {playingId === index ? '🔊 暂停' : '🔈 朗读'}
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default ChatMessages;