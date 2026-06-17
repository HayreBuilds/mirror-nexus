import { useState, useEffect } from 'react'
import axios from 'axios'
import { MapPin, Plus, Trash2, Loader } from 'lucide-react'

const PRESET_REGIONS = [
  { name: 'Sahel Region', country: 'Chad/Sudan/Mali', lat: 15.0, lon: 15.0, crisisTypes: ['drought', 'famine', 'conflict'] },
  { name: 'Bangladesh Delta', country: 'Bangladesh', lat: 23.8, lon: 90.4, crisisTypes: ['flood', 'cyclone', 'displacement'] },
  { name: 'Horn of Africa', country: 'Somalia/Ethiopia', lat: 10.0, lon: 44.0, crisisTypes: ['drought', 'famine', 'conflict'] },
  { name: 'Amazon Basin', country: 'Brazil', lat: -3.0, lon: -60.0, crisisTypes: ['deforestation', 'flood', 'drought'] },
]

export default function MonitorPage() {
  const [regions, setRegions] = useState<any[]>([])
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', country: '', lat: '', lon: '' })
  const [loading, setLoading] = useState(false)

  const load = () => axios.get('/api/monitor/regions').then(r => setRegions(r.data.regions ?? []))
  useEffect(() => { load() }, [])

  const addRegion = async (preset?: any) => {
    const data = preset ?? { ...form, lat: parseFloat(form.lat), lon: parseFloat(form.lon) }
    if (!data.name || !data.lat || !data.lon) return alert('Name, lat, and lon required')
    setLoading(true)
    try { await axios.post('/api/monitor/region', data); await load(); setAdding(false); setForm({ name: '', country: '', lat: '', lon: '' }) }
    catch (e: any) { alert(e.response?.data?.error ?? e.message) }
    setLoading(false)
  }

  const deleteRegion = async (id: string) => {
    await axios.delete(`/api/monitor/regions/${id}`)
    setRegions(regions.filter(r => r.id !== id))
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Monitored Regions</h1>
          <p className="text-gray-400">Configure regions for continuous crisis monitoring</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setAdding(!adding)}>
          <Plus className="w-4 h-4" />Add Region
        </button>
      </div>

      {adding && (
        <div className="card space-y-4">
          <h3 className="font-semibold text-white">Add Monitoring Region</h3>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Region Name</label><input className="input" placeholder="Sahel Region" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="label">Country/Area</label><input className="input" placeholder="Chad/Sudan" value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} /></div>
            <div><label className="label">Latitude</label><input className="input" type="number" placeholder="15.0" value={form.lat} onChange={e => setForm({ ...form, lat: e.target.value })} /></div>
            <div><label className="label">Longitude</label><input className="input" type="number" placeholder="15.0" value={form.lon} onChange={e => setForm({ ...form, lon: e.target.value })} /></div>
          </div>
          <div>
            <div className="label">Quick Add — At-Risk Regions</div>
            <div className="grid grid-cols-2 gap-2">
              {PRESET_REGIONS.map(p => (
                <button key={p.name} onClick={() => addRegion(p)} className="text-xs text-left bg-gray-800 hover:bg-gray-700 rounded-lg px-3 py-2 transition-colors">
                  <span className="text-blue-400 font-medium">{p.name}</span> · <span className="text-gray-400">{p.country}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-3">
            <button className="btn-primary flex-1 flex items-center justify-center gap-2" onClick={() => addRegion()} disabled={loading}>
              {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}Add Region
            </button>
            <button className="btn-secondary px-6" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        {regions.length === 0 && !adding && <div className="col-span-3 card text-center py-12 text-gray-500">No regions monitored. Add your first region.</div>}
        {regions.map(r => (
          <div key={r.id} className="card hover:border-blue-600 transition-colors">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 bg-blue-900 rounded-xl flex items-center justify-center"><MapPin className="w-5 h-5 text-blue-400" /></div>
              <button onClick={() => deleteRegion(r.id)} className="text-gray-600 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
            </div>
            <div className="font-semibold text-white">{r.name}</div>
            <div className="text-sm text-gray-400 mt-0.5">{r.country}</div>
            <div className="text-xs text-gray-600 mt-1">📍 {r.lat.toFixed(2)}°, {r.lon.toFixed(2)}°</div>
            {r.crisis_types?.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {r.crisis_types.map((t: string) => <span key={t} className="badge badge-blue text-xs">{t}</span>)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
