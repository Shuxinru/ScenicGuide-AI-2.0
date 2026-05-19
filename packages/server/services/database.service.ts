import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'tour_guide',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// 1、查询景点信息
export async function getScenicSpotInfo(spotName: string): Promise<string> {
    try {
        const [rows] = await pool.execute(
            `SELECT location, detailed_intro, highlights, open_info FROM scenic_spots WHERE spot_name LIKE ? LIMIT 1`,
            [`%${spotName}%`]
        );
        
        const data = rows as any[];
        if (data.length > 0) {
            const spot = data[0];
            return `景点【${spotName}】信息 -> 位置：${spot.location}；介绍：${spot.detailed_intro}；亮点：${spot.highlights}；开放信息：${spot.open_info}`;
        }
        return `抱歉，数据库中未找到关于【${spotName}】的景点信息。`;
    } catch (error) {
        console.error("景点查询失败:", error);
        return "查询景点信息时出错。";
    }
}

// 2、查票价
export async function getTicketInfoFromDB(ticketType: string): Promise<string> {
    try {
        const [rows] = await pool.execute(
            'SELECT price, target_audience FROM ticket_policies WHERE ticket_type = ?',
            [ticketType]
        );
        
        const data = rows as any[];
        if (data.length > 0) {
            return `数据库返回：${ticketType}的价格是 ${data[0].price} 元，适用人群是：${data[0].target_audience}`;
        }
        return "数据库里没有找到这种票的信息。";
    } catch (error) {
        console.error("数据库查询失败:", error);
        return "抱歉，查询数据库时出现内部错误。";
    }
}

//3、查询游客历史大数据
export async function getTouristFeedback(attractionName: string): Promise<string> {
    try {
        const [rows] = await pool.execute(
            `SELECT AVG(satisfaction) as avg_score, AVG(stay_duration) as avg_time, COUNT(id) as visitor_count 
             FROM tourist_behavior WHERE attraction_name LIKE ?`,
            [`%${attractionName}%`]
        );
        
        const data = rows as any[];
        if (data.length > 0 && data[0].visitor_count > 0) {
            const stats = data[0];
            return `【${attractionName}】的游客大数据 -> 历史共有 ${stats.visitor_count} 名游客打卡，平均满意度：${Number(stats.avg_score).toFixed(1)}分(满分5分)，平均游玩时长约：${Number(stats.avg_time).toFixed(1)} 小时。`;
        }
        return `暂无【${attractionName}】的游客行为数据。`;
    } catch (error) {
        console.error("游客数据查询失败:", error);
        return "查询游客大数据时出错。";
    }
}
// 4：查询游玩路线 
export async function getTourRoute(routeType: string): Promise<string> {
    try {
        // 如果游客没明确说类型，默认给个自然风光或者让他们选
        const keyword = routeType ? `%${routeType}%` : '%';
        const [rows] = await pool.execute(
            `SELECT route_type, duration, path, key_points, experiences FROM tour_routes WHERE route_type LIKE ? LIMIT 1`,
            [keyword]
        );
        
        const data = rows as any[];
        if (data.length > 0) {
            const route = data[0];
            return `为您推荐【${route.route_type}】路线：预计耗时 ${route.duration}。路线走向：${route.path}。核心打卡点：${route.key_points}。特色体验：${route.experiences}。`;
        }
        return `抱歉，暂时没有找到完全匹配的特色游玩路线，建议您沿着菩提大道慢慢游览哦。`;
    } catch (error) {
        console.error("路线查询失败:", error);
        return "查询路线信息时出错。";
    }
}

//  5：查询景区整体概况 
export async function getScenicOverview(): Promise<string> {
    try {
        // 概况表通常只有一条总数据，直接查第一条即可
        const [rows] = await pool.execute(
            `SELECT location, area, level, history, culture FROM scenic_overview LIMIT 1`
        );
        
        const data = rows as any[];
        if (data.length > 0) {
            const info = data[0];
            return `【灵山胜境概况】位置：${info.location}；占地面积：${info.area}；景区级别：${info.level}；历史背景：${info.history}；文化底蕴：${info.culture}。`;
        }
        return `抱歉，暂时无法获取景区整体概况。`;
    } catch (error) {
        console.error("概况查询失败:", error);
        return "查询景区概况时出错。";
    }
}

//  6：查询文化内涵 
export async function getCulturalInfo(keyword: string): Promise<string> {
    try {
        const search = keyword ? `%${keyword}%` : '%';
        const [rows] = await pool.execute(
            `SELECT culture_type, content FROM cultural_shturl WHERE culture_type LIKE ?`,
            [search]
        );
        const data = rows as any[];
        if (data.length > 0) {
            return data.map(item => `【${item.culture_type}】：${item.content}`).join('\n');
        }
        return `抱歉，未找到相关的文化信息。`;
    } catch (error) {
        console.error("文化查询失败:", error);
        return "查询文化信息时出错。";
    }
}

// 7：查询历史沿革 
export async function getHistoryInfo(keyword: string): Promise<string> {
    try {
        const search = keyword ? `%${keyword}%` : '%';
        const [rows] = await pool.execute(
            `SELECT period, event, detail FROM history_shturl WHERE period LIKE ? OR event LIKE ?`,
            [search, search]
        );
        const data = rows as any[];
        if (data.length > 0) {
            return data.map(item => `【${item.period}】${item.event}：${item.detail}`).join('\n');
        }
        return `抱歉，未找到相关的历史信息。`;
    } catch (error) {
        console.error("历史查询失败:", error);
        return "查询历史信息时出错。";
    }
}

//  8：查询演出时间表
export async function getPerformanceInfo(showName: string): Promise<string> {
    try {
        const search = showName ? `%${showName}%` : '%';
        const [rows] = await pool.execute(
            `SELECT show_name, location, show_time, duration, note FROM performance_shturl WHERE show_name LIKE ?`,
            [search]
        );
        const data = rows as any[];
        if (data.length > 0) {
            return data.map(item => `演出【${item.show_name}】-> 地点：${item.location}；时间：${item.show_time}；时长：${item.duration}；备注：${item.note}`).join('\n');
        }
        return `抱歉，未找到关于演出的信息。`;
    } catch (error) {
        console.error("演出查询失败:", error);
        return "查询演出信息时出错。";
    }
}

// 9：查询旅游攻略/贴士
export async function getTravelTips(category: string): Promise<string> {
    try {
        const search = category ? `%${category}%` : '%';
        const [rows] = await pool.execute(
            `SELECT tip_category, content FROM travel_shturl WHERE tip_category LIKE ?`,
            [search]
        );
        const data = rows as any[];
        if (data.length > 0) {
            return data.map(item => `【${item.tip_category}】：${item.content}`).join('\n');
        }
        return `抱歉，未找到相关的旅游贴士。`;
    } catch (error) {
        console.error("攻略查询失败:", error);
        return "查询攻略时出错。";
    }
}