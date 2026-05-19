export default function DataScreen() {
  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-4">4. 数据大屏概览</h2>
      <div className="grid grid-cols-2 gap-4">
        <div className="border p-4 rounded bg-blue-50">
          <h3>当日服务人次</h3>
          <p className="text-2xl font-bold">128 人次</p>
        </div>
        <div className="border p-4 rounded bg-green-50">
          <h3>本周服务人次</h3>
          <p className="text-2xl font-bold">856 人次</p>
        </div>
        <div className="border p-4 rounded bg-yellow-50">
          <h3>热门问答TOP1</h3>
          <p>景区开放时间是什么？</p>
        </div>
        <div className="border p-4 rounded bg-purple-50">
          <h3>游客满意度</h3>
          <p className="text-2xl font-bold">96%</p>
        </div>
      </div>
    </div>
  )
}