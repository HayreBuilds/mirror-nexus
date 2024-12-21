import { useState, useEffect } from 'react'
import axios from 'axios'
import { AlertTriangle, Loader, TrendingUp, Shield, Zap } from 'lucide-react'

const CRISIS_TYPES = ['drought', 'flood', 'famine', 'conflict', 'disease outbreak', 'cyclone', 'earthquake', 'political instability', 'economic collapse']

export default function CrisisPage() {
  const [regions, setRegions] = useState<any[]>([])
  const [selectedRegion, setSelectedRegion] = useState('')
  const [crisisType, setCrisisType] = useState('drought')
  const [analyses, setAnalyses] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState<any>(null)
  const [scenario, setScenario] = useState('')
  const [intervention, setIntervention] = useState('')
  const [simResult, setSimResult] = useState('')
  const [simLoading, setSimLoading] = useState(false)

  useEffect(() => {
    axios.get('/api/monitor/regions').then(r => setRegions(r.data.regions ?? []))
    axios.get('/api/crisis/analyses').then(r => setAnalyses(r.data.analyses ?? []))
  }, [])

  const analyze = async () => {
    if (!selectedRegion) return
    setLoading(true)
    try {
      const res = await axios.post('/api/crisis/analyze', { regionId: selectedRegion, crisisType })
      setSelected(res.data)
      setAnalyses(a => [res.data, ...a])
    } catch (e: any) { alert(e.response?.data?.error ?? e.message) }
    setLoading(false)
  }

  const simulate = async () => {
    if (!scenario || !intervention) return
    setSimLoading(true); setSimResult('')
    try {
      const res = await axios.post('/api/crisis/simulate-intervention', { scenario, intervention })
      setSimResult(res.data.simulation)
    } catch (e: any) { alert(e.response?.data?.error ?? e.message) }
    setSimLoading(false)
  }

  const riskColor = (p: number) => p >= 0.9 ? 'text-red-400' : p >= 0.75 ? 'text-orange-400' : p >= 0.5 ? 'text-yellow-400' : 'text-green-400'

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-white">Crisis Analysis</h1>
      <div className="grid grid-cols-3 gap-6">
        <div className="space-y-4">
          <div className="card space-y-3">
            <h3 className="font-semibold text-white flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-orange-400" />Run Analysis</h3>
            <div>
              <label className="label">Region</label>
              <select className="input" value={selectedRegion} onChange={e => setSelectedRegion(e.target.value)}>
                <option value="">-- Select region --</option>
                {regions.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Crisis Type</label>
              <select className="input" value={crisisType} onChange={e => setCrisisType(e.target.value)}>
                {CRISIS_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <button className="btn-primary w-full flex items-center justify-center gap-2" onClick={analyze} disabled={loading || !selectedRegion}>
              {loading ? <Loader className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
              Analyze Risk
            </button>
          </div>

          <div className="card space-y-3">
            <h3 className="font-semibold text-white flex items-center gap-2"><Zap className="w-4 h-4 text-yellow-400" />Intervention Simulator</h3>
            <textarea className="input resize-none h-16 text-xs" placeholder="Drought crisis in Sahel: 3M people affected, wells drying..." value={scenario} onChange={e => setScenario(e.target.value)} />
            <textarea className="input resize-none h-16 text-xs" placeholder="Deploy 500 water purification units, establish emergency food corridors..." value={intervention} onChange={e => setIntervention(e.target.value)} />
            <button className="btn-secondary w-full flex items-center justify-center gap-2 text-sm" onClick={simulate} disabled={simLoading || !scenario || !intervention}>
              {simLoading ? <Loader className="w-3 h-3 animate-spin" /> : <Shield className="w-3 h-3" />}
              Simulate Intervention
            </button>
            {simResult && <div className="text-xs text-gray-300 whitespace-pre-wrap bg-gray-800 rounded-lg p-3 max-h-48 overflow-auto">{simResult}</div>}
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold text-gray-400 uppercase mb-3">Past Analyses</h3>
            <div className="space-y-2 max-h-48 overflow-auto">
              {analyses.map((a: any) => (
                <div key={a.id} className="flex items-center justify-between bg-gray-800 rounded-lg px-3 py-2 cursor-pointer hover:bg-gray-700" onClick={() => setSelected(a)}>
                  <div className="text-xs"><div className="text-white">{a.region_name ?? a.crisis_type}</div><div className="text-gray-500">{a.crisis_type}</div></div>
                  <span className={`text-sm font-bold ${riskColor(a.probability)}`}>{Math.round(a.probability * 100)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-span-2">
          {loading && <div className="card flex flex-col items-center justify-center py-16"><Loader className="w-10 h-10 text-blue-400 animate-spin mb-4" /><div className="text-white font-medium">NEXUS analyzing crisis signals...</div><div className="text-gray-400 text-sm mt-1">FourCastNet + Nemotron-Ultra processing</div></div>}
          {selected && !loading && (
            <div className="space-y-4">
              <div className="card">
                <div className="flex items-center gap-3 mb-4">
                  <div className={`text-4xl font-bold ${riskColor(selected.analysis?.probability ?? selected.probability)}`}>
                    {Math.round((selected.analysis?.probability ?? selected.probability ?? 0) * 100)}%
                  </div>
                  <div>
                    <div className="text-white font-semibold text-lg capitalize">{selected.crisisType ?? selected.crisis_type} Risk</div>
                    <div className="text-sm text-gray-400">{selected.region ?? selected.region_name} · Timeline: {selected.analysis?.timeline ?? selected.timeline}</div>
                    <span className={`badge ${(selected.analysis?.confidence ?? selected.confidence) === 'High' ? 'badge-red' : (selected.analysis?.confidence ?? selected.confidence) === 'Medium' ? 'badge-yellow' : 'badge-green'} mt-1`}>
                      {selected.analysis?.confidence ?? selected.confidence} Confidence
                    </span>
                  </div>
                </div>
                <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">{selected.analysis?.briefing ?? selected.briefing}</div>
              </div>
              {(selected.analysis?.earlyWarnings ?? JSON.parse(selected.early_warnings ?? '[]')).length > 0 && (
                <div className="card">
                  <h3 className="font-semibold text-white mb-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-yellow-400" />Early Warning Signals</h3>
                  <ul className="space-y-2">{(selected.analysis?.earlyWarnings ?? JSON.parse(selected.early_warnings ?? '[]')).map((w: string, i: number) => (<li key={i} className="text-sm text-gray-300 flex gap-2"><span className="text-yellow-400">⚡</span>{w}</li>))}</ul>
                </div>
              )}
              {(selected.analysis?.interventions ?? JSON.parse(selected.interventions ?? '[]')).length > 0 && (
                <div className="card">
                  <h3 className="font-semibold text-white mb-3 flex items-center gap-2"><Shield className="w-4 h-4 text-green-400" />Recommended Interventions</h3>
                  <ul className="space-y-2">{(selected.analysis?.interventions ?? JSON.parse(selected.interventions ?? '[]')).map((inv: string, i: number) => (<li key={i} className="text-sm text-gray-300 flex gap-2"><span className="text-green-400">✓</span>{inv}</li>))}</ul>
                </div>
              )}
            </div>
          )}
          {!loading && !selected && <div className="card flex items-center justify-center py-20 text-gray-500">Select a region and crisis type to analyze</div>}
        </div>
      </div>
    </div>
  )
}
