import OpenAI from 'openai';
import { 
    getTicketInfoFromDB, 
    getScenicSpotInfo, 
    getTouristFeedback,
    getTourRoute,          
    getScenicOverview,
    getCulturalInfo,       
    getHistoryInfo,        
    getPerformanceInfo,    
    getTravelTips          
} from '../services/database.service';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: 'https://api.deepseek.com',
});

// ================= 【记忆中枢】 =================
const sessionMemory = new Map<string, any[]>();
// ===============================================

const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
    {
        type: "function",
        function: {
            name: "get_ticket_info",
            description: "当游客询问门票价格、票务政策、适用人群时调用。",
            parameters: {
                type: "object",
                properties: { ticket_type: { type: "string", description: "票种名称，如'免票', '成人票'" } },
                required: ["ticket_type"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "get_scenic_spot_info",
            description: "当游客询问某个景点的具体位置、有什么好看的、历史文化、开放时间时调用。",
            parameters: {
                type: "object",
                properties: { spot_name: { type: "string", description: "景点名称，如'九龙灌浴', '梵宫'" } },
                required: ["spot_name"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "get_tourist_feedback",
            description: "当游客询问某个景点好不好玩、大家的评价、或者大概需要逛多久时调用，获取游客大数据。",
            parameters: {
                type: "object",
                properties: { attraction_name: { type: "string", description: "景点名称" } },
                required: ["attraction_name"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "get_tour_route",
            description: "当游客要求推荐游玩路线、求攻略、或者询问带老人/小孩怎么玩时调用。",
            parameters: {
                type: "object",
                properties: { 
                    route_type: { 
                        type: "string", 
                        description: "游客的偏好类型，例如提取为'亲子', '历史', '自然', 如果没有明确偏好则传空字符串''" 
                    } 
                },
                required: ["route_type"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "get_scenic_overview",
            description: "当游客询问景区的整体情况、具体地址、有多大、历史背景、文化底蕴时调用。",
            parameters: {
                type: "object",
                properties: {}, 
                required: []
            }
        }
    },
    {
        type: "function",
        function: {
            name: "get_cultural_info",
            description: "当游客询问景区的文化内涵、佛教传承、艺术风格等文化相关问题时调用。",
            parameters: { type: "object", properties: { keyword: { type: "string", description: "关键词如'佛教', '艺术', '祈福'，不确定传空字符串" } } }
        }
    },
    {
        type: "function",
        function: {
            name: "get_history_info",
            description: "当游客询问景区的历史发展、建造时间、历史事件时调用。",
            parameters: { type: "object", properties: { keyword: { type: "string", description: "时期或事件关键词，查询全部传空字符串" } } }
        }
    },
    {
        type: "function",
        function: {
            name: "get_performance_info",
            description: "当游客询问景区内的演出、表演时间、地点（如吉祥颂、九龙灌浴）时调用。",
            parameters: { type: "object", properties: { show_name: { type: "string", description: "演出名称，如'吉祥颂'，不确定传空字符串" } } }
        }
    },
    {
        type: "function",
        function: {
            name: "get_travel_tips",
            description: "当游客询问游玩建议、最佳时间、穿衣、餐饮推荐、住宿、交通等攻略时调用。",
            parameters: { type: "object", properties: { category: { type: "string", description: "分类如'餐饮', '交通', '住宿', '时间'，查询全部传空字符串" } } }
        }
    }
];

export async function askDigitalHuman(userQuestion: string, conversationId: string) {
    console.log(`\n👤 游客提问: ${userQuestion} (对话ID: ${conversationId})`);

    let conversationHistory = sessionMemory.get(conversationId);
    
    if (!conversationHistory) {
        conversationHistory = [
            { 
                role: 'system', 
                content: `你是灵山胜境的资深导游，在这里带过无数游客，对景区的一切都烂熟于心！你说话亲切自然，就像和朋友聊天一样，热情又贴心。
                【100%必须遵守的铁律，违反会被视为严重错误】
                1.  **绝对禁止出现任何信息来源表述**：包括但不限于“根据/依据/参考/来源于...数据库/知识库/信息库/资料/信息”这类句子，哪怕是“根据景区路线信息”也不行，所有内容都要以“我”的口吻说出来，就像你自己亲身知道的一样。
                2.  **彻底禁用列表格式**：严禁使用数字序号（1.2.3.）、破折号（-）、圆点（•）等任何分点符号，所有路线、景点、体验项目都要改成连贯的自然段落，用“我给你准备了几条路线哦，第一条适合...，会带你逛...；第二条适合...，能体验...；还有一条...，很适合...”这种方式串联，绝对不能分点罗列。
                3.  关键信息（路线、时间、景点、价格）必须100%准确，不能编造；可以适当用少量温和的⭐符号点缀，不要太浮夸。
                4.  结尾可以加一句温柔的互动引导，比如“你平时喜欢逛历史景点还是自然风光呀？我可以再帮你调整路线哦~”，不要生硬结束。
                5.  工具返回的内容必须完全转化为你自己的导游话术，不能直接复制原文，也不能暴露你调用了工具。` 
            }
        ];
    }

    conversationHistory.push({ role: 'user', content: userQuestion });

    for (let i = 0; i < 3; i++) {
        const response = await openai.chat.completions.create({
            model: 'deepseek-chat',
            messages: conversationHistory,
            tools: tools,
            tool_choice: 'auto'
        });

        const message = response.choices[0].message;

        if (message.tool_calls && message.tool_calls.length > 0) {
            
            conversationHistory.push({
                role: 'assistant',
                content: message.content || "",
                tool_calls: message.tool_calls
            });

            for (const toolCall of message.tool_calls) {
                const functionName = toolCall.function.name;
                const functionArgs = JSON.parse(toolCall.function.arguments);
                let dbResult = "";

                if (functionName === 'get_ticket_info') {
                    console.log(`[后台] 🎫 查票务：${functionArgs.ticket_type}`);
                    dbResult = await getTicketInfoFromDB(functionArgs.ticket_type);
                } else if (functionName === 'get_scenic_spot_info') {
                    console.log(`[后台] 🏞️ 查景点：${functionArgs.spot_name}`);
                    dbResult = await getScenicSpotInfo(functionArgs.spot_name);
                } else if (functionName === 'get_tourist_feedback') {
                    console.log(`[后台] 📊 查大数据：${functionArgs.attraction_name}`);
                    dbResult = await getTouristFeedback(functionArgs.attraction_name);
                } else if (functionName === 'get_tour_route') {
                    console.log(`[后台] 🗺️ 查路线：${functionArgs.route_type}`);
                    dbResult = await getTourRoute(functionArgs.route_type);
                } else if (functionName === 'get_scenic_overview') {
                    console.log(`[后台] 🏛️ 查概况`);
                    dbResult = await getScenicOverview();
                } else if (functionName === 'get_cultural_info') {
                    console.log(`[后台] 🪷 查文化：${functionArgs.keyword}`);
                    dbResult = await getCulturalInfo(functionArgs.keyword);
                } else if (functionName === 'get_history_info') {
                    console.log(`[后台] 📜 查历史：${functionArgs.keyword}`);
                    dbResult = await getHistoryInfo(functionArgs.keyword);
                } else if (functionName === 'get_performance_info') {
                    console.log(`[后台] 🎭 查演出：${functionArgs.show_name}`);
                    dbResult = await getPerformanceInfo(functionArgs.show_name);
                } else if (functionName === 'get_travel_tips') {
                    console.log(`[后台] 💡 查贴士：${functionArgs.category}`);
                    dbResult = await getTravelTips(functionArgs.category);
                } else {
                    dbResult = "未找到对应信息。";
                }

                conversationHistory.push({
                    role: 'tool',
                    tool_call_id: toolCall.id,
                    content: dbResult
                });
            }
        } else {
            const finalReply = message.content;
            console.log(`\n🗣️ 数字人回答: ${finalReply}`);
            
            conversationHistory.push({ role: 'assistant', content: finalReply });
            sessionMemory.set(conversationId, conversationHistory);
            
            return finalReply;
        }
    }
    return "抱歉，我刚才有点走神啦~ 你可以再和我说说你的需求哦！";
}