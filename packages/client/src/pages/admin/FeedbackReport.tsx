export default function FeedbackReport() {
  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-4">3. 游客感受度报告</h2>
      <div className="border p-6 rounded bg-white space-y-4">
        <div>
          <h3 className="font-bold">游客关注点分析</h3>
          <p>70% 游客咨询：景区路线、门票、开放时间</p>
          <p>20% 游客咨询：历史文化、景点讲解</p>
        </div>
        <div>
          <h3 className="font-bold">情感趋势</h3>
          <p>正面评价：85% | 中性：10% | 负面：5%</p>
        </div>
        <div>
          <h3 className="font-bold">服务建议</h3>
          <p>1. 优化景区路线讲解内容</p>
          <p>2. 增加实时门票价格更新</p>
          <p>3. 补充小众景点文史资料</p>
        </div>
      </div>
    </div>
  )
}