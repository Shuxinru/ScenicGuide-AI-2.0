import express from 'express';
import dotenv from 'dotenv';
import router from './routes';
import mysql from 'mysql2/promise';
import cors from 'cors';

// 强制加载.env文件
dotenv.config({ path: './.env' });

const app = express();

// 1. 强制放开所有跨域（临时测试用，不限制任何前端请求）
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// 2. 解析JSON请求体
app.use(express.json());

// 3. 数据库连接测试
const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 3306
};

mysql.createConnection(dbConfig)
  .then(() => console.log('✅ 成功连接 MySQL 数据库！'))
  .catch(err => console.error('❌ 数据库连接失败：', err));

// 4. 挂载路由（必须写在最后，确保前面的中间件生效）
app.use('/', router);

// 启动服务
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`✅ 后端服务运行在 http://localhost:${port}`);
});