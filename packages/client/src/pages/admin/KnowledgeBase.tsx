import { useState, useEffect, useRef } from 'react'

type Knowledge = {
  id: string;
  title: string;
  content: string;
  type: '讲解词' | '文史资料' | '常见问题';
  source: '手动输入' | '文件上传'; // 新增：区分来源
  fileName?: string; // 新增：文件名
}

export default function KnowledgeBase() {
  const [list, setList] = useState<Knowledge[]>([])
  const [form, setForm] = useState({ title: '', content: '', type: '讲解词' as const })
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 加载本地存储的知识库
  useEffect(() => {
    const saved = localStorage.getItem('knowledge_base')
    if (saved) setList(JSON.parse(saved))
  }, [])

  // 保存到本地存储
  const saveToLocal = (newList: Knowledge[]) => {
    localStorage.setItem('knowledge_base', JSON.stringify(newList))
    setList(newList)
  }

  // 1. 手动新增知识
  const addManual = () => {
    if (!form.title || !form.content) return alert('请填写标题和内容！')
    const newItem: Knowledge = {
      id: Date.now().toString(),
      ...form,
      source: '手动输入'
    }
    saveToLocal([...list, newItem])
    setForm({ title: '', content: '', type: '讲解词' })
    alert('✅ 手动知识添加成功！')
  }

  // 2. 文件上传解析（TXT/MD）
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // 只允许txt/md文件
    if (!['text/plain', 'text/markdown'].includes(file.type) && !file.name.endsWith('.md')) {
      return alert('❌ 请上传 .txt 或 .md 文件！')
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      // 自动用文件名作为标题，内容作为解析文本
      const newItem: Knowledge = {
        id: Date.now().toString(),
        title: file.name.replace(/\.(txt|md)$/, ''), // 去掉后缀当标题
        content: content,
        type: '讲解词', // 默认类型，可修改
        source: '文件上传',
        fileName: file.name
      }
      saveToLocal([...list, newItem])
      alert(`✅ 文件「${file.name}」解析成功！已添加到知识库`)
      // 清空文件输入
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
    reader.onerror = () => alert('❌ 文件读取失败，请重试')
    reader.readAsText(file)
  }

  // 删除知识
  const deleteItem = (id: string) => {
    if (confirm('确定要删除这条知识吗？')) {
      const newList = list.filter(item => item.id !== id)
      saveToLocal(newList)
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-xl font-bold mb-6">1. 知识库管理（支持文件上传）</h2>

      {/* 两种添加方式：文件上传 + 手动输入 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* 方式1：文件上传 */}
        <div className="border p-4 rounded-lg bg-gray-50">
          <h3 className="font-bold mb-3">方式1：上传文件（TXT/MD）</h3>
          <input 
            type="file" 
            ref={fileInputRef}
            accept=".txt,.md" 
            onChange={handleFileUpload}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          <p className="text-xs text-gray-500 mt-2">支持景区讲解词、FAQ、文史资料等文本文件，自动解析内容入库</p>
        </div>

        {/* 方式2：手动输入 */}
        <div className="border p-4 rounded-lg bg-gray-50">
          <h3 className="font-bold mb-3">方式2：手动添加知识</h3>
          <input 
            className="border p-2 w-full mb-2 rounded" 
            placeholder="文档标题（如：故宫太和殿讲解词）" 
            value={form.title} 
            onChange={e => setForm({...form, title: e.target.value})} 
          />
          <select 
            className="border p-2 w-full mb-2 rounded" 
            value={form.type} 
            onChange={e => setForm({...form, type: e.target.value as any})}
          >
            <option value="讲解词">讲解词</option>
            <option value="文史资料">文史资料</option>
            <option value="常见问题">常见问题</option>
          </select>
          <textarea 
            className="border p-2 w-full mb-2 rounded h-24" 
            placeholder="文档内容（如：太和殿是故宫三大殿之一，始建于明永乐十八年...）" 
            value={form.content} 
            onChange={e => setForm({...form, content: e.target.value})} 
          />
          <button 
            onClick={addManual} 
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            手动添加知识
          </button>
        </div>
      </div>

      {/* 已上传知识库列表 */}
      <div>
        <h3 className="font-bold mb-4">📚 已有的知识库内容（共{list.length}条）</h3>
        {list.length === 0 ? (
          <p className="text-gray-500">知识库还是空的，上传文件或手动添加内容吧！</p>
        ) : (
          <div className="space-y-3">
            {list.map(item => (
              <div key={item.id} className="border p-4 rounded-lg hover:shadow-sm transition-shadow">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-bold">{item.title}</h4>
                    <p className="text-xs text-gray-500">
                      类型：{item.type} | 来源：{item.source} 
                      {item.fileName && ` | 文件：${item.fileName}`}
                    </p>
                  </div>
                  <button 
                    onClick={() => deleteItem(item.id)} 
                    className="text-red-500 text-sm hover:text-red-700"
                  >
                    删除
                  </button>
                </div>
                <p className="text-sm text-gray-700 line-clamp-3">{item.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}