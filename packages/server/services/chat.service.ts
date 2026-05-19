import openAIClient from '../llm/client';
import { conversationRepository } from '../repositories/conversation.repository';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: './.env' });

const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 3306
};

type ChatResponse = {
  id: string;
  message: string;
};

export const chatService = {
  async sendMessage(
    prompt: string,
    conversationId: string
  ): Promise<ChatResponse> {
    console.log("=== 【关键日志】请求进入chatService ===");
    console.log("用户问题：", prompt);

    try {
      // 1. 【关键修改】查询全表！去掉LIMIT 1，拿到所有数据！
      const connection = await mysql.createConnection(dbConfig);
      const [scenic] = await connection.query(`SELECT * FROM scenic_overview`);
      const [ticket] = await connection.query(`SELECT * FROM ticket_policies`);
      const [route] = await connection.query(`SELECT * FROM tour_routes`);
      await connection.end();

      console.log("✅ 数据库查询成功！");
      console.log("景区数据：", scenic);
      console.log("门票数据：", ticket); // 这里会打印所有门票数据，包括儿童票！
      console.log("路线数据：", route);

      // 2. 【关键修改】强制AI必须读取所有数据，明确要求儿童票信息
      const systemPrompt = `
你是【灵山胜境专属导游】，**必须100%遵守以下规则**：
1. 只回答灵山胜境相关问题，无关问题直接回复：抱歉，我仅能回答灵山胜境景区相关问题~
2. **必须严格使用下方【所有数据库内容】回答，一字一句都不能编造！**
3. 当用户问儿童票、优惠票时，**必须从数据库的门票政策中读取所有相关信息，哪怕是备注里的内容也要提取出来！**
4. 如果数据库里没有儿童票的信息，才可以说：抱歉，根据现有信息，未提供儿童票政策的具体规定。

【灵山胜境完整数据库】
--- 景区介绍 ---
${JSON.stringify(scenic)}

--- 门票政策（包含所有票种、优惠政策、儿童/老人票规则） ---
${JSON.stringify(ticket)}

--- 游览路线 ---
${JSON.stringify(route)}
`;

      // 3. 调用AI，温度设为0，只认数据
      const response = await openAIClient.chat.completions.create({
        model: "deepseek-v4-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt }
        ],
        temperature: 0, // 彻底关闭创造性，只读取数据库
        max_tokens: 1024,
      });

      const reply = response.choices[0]?.message?.content || "抱歉，我仅能回答灵山胜境景区相关问题~";
      console.log("✅ AI最终回复：", reply);
      return { id: response.id || "0", message: reply };

    } catch (error) {
      console.error("❌ 错误：", error);
      return { id: "0", message: "服务异常" };
    }
  },
};