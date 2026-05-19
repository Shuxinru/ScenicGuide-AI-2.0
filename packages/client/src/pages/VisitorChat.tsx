// VisitorChat.tsx：游客端聊天页面，只做容器，不写重复代码
import Chatbot from '../components/chat/Chatbot';

export default function VisitorChat() {
  return (
    <div className="h-full">
      <Chatbot />
    </div>
  );
}