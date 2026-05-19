import { useState, useEffect } from 'react'

export default function AvatarManage() {
  const [config, setConfig] = useState({
    appearance: '古风',
    clothes: '汉服',
    voice: '女声-晓溪',
  })

  useEffect(() => {
    const data = localStorage.getItem('avatar')
    if (data) setConfig(JSON.parse(data))
  }, [])

  const save = () => {
    localStorage.setItem('avatar', JSON.stringify(config))
    alert('保存成功！')
  }

  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-4">2. 数字人形象管理</h2>
      <div className="space-y-4 max-w-md">
        <div>
          <label className="block mb-1">外观风格</label>
          <select className="border p-2 w-full" value={config.appearance} onChange={e => setConfig({...config, appearance: e.target.value})}>
            <option>古风</option><option>现代</option><option>卡通</option>
          </select>
        </div>
        <div>
          <label className="block mb-1">服装</label>
          <select className="border p-2 w-full" value={config.clothes} onChange={e => setConfig({...config, clothes: e.target.value})}>
            <option>汉服</option><option>休闲装</option><option>正装</option>
          </select>
        </div>
        <div>
          <label className="block mb-1">声音</label>
          <select className="border p-2 w-full" value={config.voice} onChange={e => setConfig({...config, voice: e.target.value})}>
            <option>女声-晓溪</option><option>男声-云希</option>
          </select>
        </div>
        <button onClick={save} className="bg-green-600 text-white px-4 py-2 rounded">保存配置</button>
      </div>
    </div>
  )
}
