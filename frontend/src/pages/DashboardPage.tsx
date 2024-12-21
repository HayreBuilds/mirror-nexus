import { useState, useEffect } from 'react'
import axios from 'axios'
import { Globe, AlertTriangle, Activity, MapPin, Bell } from 'lucide-react'

export default function DashboardPage() {
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    const load = () => axios.get('/api/dashboard/global').then(r => setData(r.data)).catch(() => {})
    load()
    const interval = setInterval(load, 15000)
    return () => clearInterval(interval)
  }, [])

  const riskColor = (prob: number) => prob >= 0.9 ? 'text-red-400' : prob >= 0.75 ? 'text-orange-400' : prob >= 0.5 ? 'text-yellow-400' : 'text-green-400'
  const riskBg = (prob: number) => prob >= 0.9 ? 'bg-red-900/30 border-red-800' : prob >= 0.75 ? 'bg-orange-900/30 border-orange-800' : prob >= 0.5 ? 'bg-yellow-900/30 border-yellow-800' : 'bg-green-900/30 border-green-800'

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-900 rounded-xl flex items-center justify-center"><Globe className="w-6 h-6 text-blue-400" /></div>
        <div>
          <h1 className="text-3xl font-bold text-white">Global Crisis Monitor</h1>
          <p className="text-gray-400">NEXUS — Earth's Immune System · {data?.regions ?? 0} regions monitored</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Monitored Regions', value: data?.regions ?? 0, icon: MapPin, color: 'text-blue-400' },
          { label: 'Active Alerts', value: data?.activeAlerts ?? 0, icon: Bell, color: 'text-red-400' },
          { label: 'Analyses Run', value: data?.analyses ?? 0, icon: Activity, color: 'text-green-400' },
          { label: 'Status', value: 'ACTIVE', icon: Globe, color: 'text-emerald-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card">
            <Icon className={`w-5 h-5 ${color} mb-2`} />
            <div className={`text-2xl font-bold ${color}`}>{value}</div>
            <div className="text-sm text-gray-400">{label}</div>
          </div>
        ))}
      </div>

      {data?.recentAlerts?.length > 0 && (
        <div className="card">
          <h3 className="flex items-center gap-2 font-semibold text-white mb-4"><Bell className="w-5 h-5 text-red-400" />Active Alerts</h3>
          <div className="space-y-3">
            {data.recentAlerts.map((alert: any) => (
              <div key={alert.id} className={`border rounded-xl p-4 ${alert.severity === 'CRITICAL' ? 'bg-red-900/30 border-red-800' : 'bg-orange-900/30 border-orange-800'}`}>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold ${alert.severity === 'CRITICAL' ? 'text-red-400' : 'text-orange-400'}`}>{alert.severity}</span>
                  <span className="text-sm text-gray-200">{alert.message}</span>
                </div>
                <div className="text-xs text-gray-500 mt-1">{new Date(alert.created_at).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {data?.recentAnalyses?.length > 0 && (
        <div className="card">
          <h3 className="flex items-center gap-2 font-semibold text-white mb-4"><Activity className="w-5 h-5 text-blue-400" />Recent Crisis Analyses</h3>
          <div className="space-y-3">
            {data.recentAnalyses.map((a: any, i: number) => (
              <div key={i} className={`border rounded-xl p-4 ${riskBg(a.probability)}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-white">{a.crisis_type} — Region {a.region_id?.slice(0, 8)}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{new Date(a.created_at).toLocaleString()}</div>
                  </div>
                  <div className="text-right">
                    <div className={`text-xl font-bold ${riskColor(a.probability)}`}>{Math.round(a.probability * 100)}%</div>
                    <div className="text-xs text-gray-400">{a.confidence} confidence</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!data?.recentAnalyses?.length && (
        <div className="card flex flex-col items-center justify-center py-16">
          <Globe className="w-16 h-16 text-gray-700 mb-4" />
          <div className="text-gray-400 font-medium">No crisis data yet</div>
          <div className="text-gray-600 text-sm mt-1">Add regions to monitor and run crisis analyses</div>
        </div>
      )}
    </div>
  )
}
