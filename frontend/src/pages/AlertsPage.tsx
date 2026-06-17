import { useState, useEffect } from 'react'
import axios from 'axios'
import { Bell, CheckCircle, AlertTriangle, Megaphone, Loader } from 'lucide-react'

const LANGUAGES = ['English', 'French', 'Arabic', 'Spanish', 'Swahili', 'Hindi', 'Mandarin']

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<any[]>([])
  const [unack, setUnack] = useState(0)
  const [situation, setSituation] = useState('')
  const [selectedLangs, setSelectedLangs] = useState(['English', 'French', 'Arabic'])
  const [broadcastResult, setBroadcastResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const load = () => axios.get('/api/alerts').then(r => { setAlerts(r.data.alerts ?? []); setUnack(r.data.unacknowledged ?? 0) })
  useEffect(() => { load() }, [])

  const ack = async (id: string) => {
    await axios.post(`/api/alerts/${id}/acknowledge`)
    setAlerts(alerts.map(a => a.id === id ? { ...a, acknowledged: 1 } : a))
    setUnack(Math.max(0, unack - 1))
  }

  const broadcast = async () => {
    if (!situation.trim()) return
    setLoading(true); setBroadcastResult(null)
    try {
      const res = await axios.post('/api/alerts/broadcast', { situation, languages: selectedLangs })
      setBroadcastResult(res.data)
    } catch (e: any) { alert(e.response?.data?.error ?? e.message) }
    setLoading(false)
  }

  const toggleLang = (l: string) => setSelectedLangs(prev => prev.includes(l) ? prev.filter(x => x !== l) : [...prev, l])

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Alert Center</h1>
          <p className="text-gray-400">Multi-language emergency broadcast via NVIDIA Riva Translate</p>
        </div>
        {unack > 0 && <span className="badge badge-red text-sm">{unack} unacknowledged</span>}
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="card space-y-4">
            <h3 className="font-semibold text-white flex items-center gap-2"><Megaphone className="w-4 h-4 text-blue-400" />Emergency Broadcast</h3>
            <div><label className="label">Situation Description</label><textarea className="input resize-none h-24" placeholder="Severe flooding affecting 50,000 people in eastern coastal regions..." value={situation} onChange={e => setSituation(e.target.value)} /></div>
            <div>
              <label className="label">Broadcast Languages</label>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map(l => (
                  <button key={l} onClick={() => toggleLang(l)}
                    className={`text-sm px-3 py-1 rounded-full border transition-colors ${selectedLangs.includes(l) ? 'bg-blue-600 border-blue-500 text-white' : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white'}`}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <button className="btn-primary w-full flex items-center justify-center gap-2" onClick={broadcast} disabled={loading || !situation.trim()}>
              {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />}
              Broadcast in {selectedLangs.length} Languages
            </button>
          </div>
          {broadcastResult && (
            <div className="card space-y-3">
              <h3 className="font-semibold text-white">Broadcast Messages</h3>
              {Object.entries(broadcastResult.alerts ?? {}).map(([lang, msg]) => (
                <div key={lang} className="bg-gray-800 rounded-lg p-3">
                  <div className="text-xs text-blue-400 font-medium mb-1">{lang}</div>
                  <div className="text-sm text-gray-300">{msg as string}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold text-white">System Alerts</h3>
          {alerts.length === 0 && <div className="card text-center py-8 text-gray-500">No alerts generated yet</div>}
          {alerts.map(a => (
            <div key={a.id} className={`card border ${a.severity === 'CRITICAL' ? 'border-red-800 bg-red-900/20' : a.severity === 'HIGH' ? 'border-orange-800 bg-orange-900/20' : 'border-gray-800'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {!a.acknowledged ? <AlertTriangle className={`w-5 h-5 mt-0.5 flex-shrink-0 ${a.severity === 'CRITICAL' ? 'text-red-400' : 'text-orange-400'}`} /> : <CheckCircle className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`badge ${a.severity === 'CRITICAL' ? 'badge-red' : a.severity === 'HIGH' ? 'badge-yellow' : 'badge-blue'}`}>{a.severity}</span>
                      {a.region_name && <span className="text-xs text-gray-400">{a.region_name}</span>}
                    </div>
                    <div className="text-sm text-gray-200">{a.message}</div>
                    <div className="text-xs text-gray-500 mt-1">{new Date(a.created_at).toLocaleString()}</div>
                  </div>
                </div>
                {!a.acknowledged && (
                  <button onClick={() => ack(a.id)} className="text-xs text-green-400 hover:text-green-300 border border-green-800 hover:border-green-600 rounded px-2 py-1 flex-shrink-0 transition-colors">
                    Acknowledge
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
