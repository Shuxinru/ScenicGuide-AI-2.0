import express from 'express';
import { chatService } from './services/chat.service';

const router = express.Router();

router.post('/api/chat', async (req, res) => {
  console.log("🔥【路由日志】收到请求！body:", req.body);
  
  try {
    const { prompt, conversationId } = req.body;
    const response = await chatService.sendMessage(prompt, conversationId);
    res.json(response);
  } catch (error) {
    console.error("❌【路由日志】请求失败：", error);
    res.status(500).json({ error: "服务异常" });
  }
});

export default router;