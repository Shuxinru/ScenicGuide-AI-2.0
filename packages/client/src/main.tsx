import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import VisitorChat from './pages/VisitorChat'
import AdminLayout from './pages/admin'
// 导入4个管理后台功能
import KnowledgeBase from './pages/admin/KnowledgeBase'
import AvatarManage from './pages/admin/AvatarManage'
import FeedbackReport from './pages/admin/FeedbackReport'
import DataScreen from './pages/admin/DataScreen'
import './index.css'

// 根导航：切换 游客端 / 管理后台
function RootNav() {
  return (
    <div className="flex gap-4 p-3 bg-gray-100 border-b">
      <Link to="/" className="px-4 py-2 bg-blue-500 text-white rounded">游客端（聊天）</Link>
      <Link to="/admin" className="px-4 py-2 bg-green-600 text-white rounded">管理后台</Link>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Router>
      <RootNav />
      <Routes>
        {/* 游客聊天端 */}
        <Route path="/" element={<VisitorChat />} />
        {/* 管理后台 */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="knowledge" element={<KnowledgeBase />} />
          <Route path="avatar" element={<AvatarManage />} />
          <Route path="report" element={<FeedbackReport />} />
          <Route path="data" element={<DataScreen />} />
        </Route>
      </Routes>
    </Router>
  </React.StrictMode>,
)