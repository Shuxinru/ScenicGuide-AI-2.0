import type { Request, Response } from 'express';
// 1. 引入咱们刚写好的超级大脑
import { askDigitalHuman } from '../llm/deepseek.service'; 
import z from 'zod';

// 保持你原有的严格校验，极其规范！
const chatSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(1, 'Prompt is required.')
    .max(1000, 'Prompt is too long (max 1000 characters)'),
  conversationId: z.string().uuid(),
});

// Public interface
export const chatController = {
  async sendMessage(req: Request, res: Response) {
    const parseResult = chatSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json(parseResult.error.format());
      return;
    }

    try {
      const { prompt, conversationId } = req.body;
      console.log(`\n[API 接收到请求] 对话ID: ${conversationId}`);
      
      // 2. 【核心替换】：把原本的 chatService 换成我们的 DeepSeek
      const aiReply = await askDigitalHuman(prompt, conversationId);

      // 3. 保持你原有的返回格式，这样你的前端完全不需要改任何代码！
      res.json({ message: aiReply });
      
    } catch (error) {
      console.error('Chat API 崩溃啦:', error);
      res.status(500).json({ error: 'Failed to generate a response.' });
    }
  },
};