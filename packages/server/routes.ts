import express from 'express';
import { askDigitalHuman } from './llm/deepseek.service';

const router = express.Router();

router.post('/api/chat', async (req, res) => {
  console.log('🔥【路由日志】收到请求！转交给超级大脑处理...');

  try {
    const { prompt, conversationId } = req.body;

    const aiReply = await askDigitalHuman(prompt, conversationId);

    res.json({ message: aiReply });
  } catch (error) {
    console.error('❌【路由日志】请求失败：', error);
    res.status(500).json({ error: '服务异常' });
  }
});

export default router;
