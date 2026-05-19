import { Outlet, Link } from 'react-router-dom'

export default function AdminLayout() {
  return (
    <div className="flex h-[calc(100vh-60px)]">
      {/* 侧边栏 */}
      <div className="w-64 bg-gray-800 text-white p-4">
        <h3 className="font-bold text-lg mb-6">管理后台</h3>
        <ul className="space-y-2">
          <li><Link to="/admin/knowledge" className="block p-2 hover:bg-gray-700 rounded">1.知识库管理</Link></li>
          <li><Link to="/admin/avatar" className="block p-2 hover:bg-gray-700 rounded">2.数字人形象管理</Link></li>
          <li><Link to="/admin/report" className="block p-2 hover:bg-gray-700 rounded">3.游客感受度报告</Link></li>
          <li><Link to="/admin/data" className="block p-2 hover:bg-gray-700 rounded">4.数据大屏概览</Link></li>
        </ul>
      </div>
      {/* 内容区域 */}
      <div className="flex-1 overflow-y-auto bg-gray-50">
        <Outlet />
      </div>
    </div>
  )
}