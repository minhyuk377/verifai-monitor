import { useWebSocket } from '../hooks/useWebSocket'
import RedisStats from './RedisStats'
import QueueStatus from './QueueStatus'
import WorkerList from './WorkerList'
import TaskHistory from './TaskHistory'

function StatCard({ title, value, subtitle, color = 'blue' }: {
  title: string
  value: string | number
  subtitle?: string
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple'
}) {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200',
    green: 'bg-green-50 border-green-200',
    yellow: 'bg-yellow-50 border-yellow-200',
    red: 'bg-red-50 border-red-200',
    purple: 'bg-purple-50 border-purple-200',
  }

  return (
    <div className={`rounded-lg border p-4 ${colorClasses[color]}`}>
      <div className="text-sm font-medium text-gray-600">{title}</div>
      <div className="mt-1 text-2xl font-bold text-gray-900">{value}</div>
      {subtitle && <div className="mt-1 text-xs text-gray-500">{subtitle}</div>}
    </div>
  )
}

function ConnectionStatus({ isConnected, error, onReconnect }: {
  isConnected: boolean
  error: string | null
  onReconnect: () => void
}) {
  return (
    <div className="flex items-center gap-2">
      <div className={`h-3 w-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
      <span className="text-sm text-gray-600">
        {isConnected ? 'Connected' : error || 'Disconnected'}
      </span>
      {!isConnected && (
        <button
          onClick={onReconnect}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          Reconnect
        </button>
      )}
    </div>
  )
}

export default function Dashboard() {
  const wsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws/monitor`
  const { data, isConnected, error, reconnect } = useWebSocket(wsUrl)

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Verifai Monitor</h1>
              <p className="text-sm text-gray-500">Redis / TaskIQ / Worker Dashboard</p>
            </div>
            <ConnectionStatus
              isConnected={isConnected}
              error={error}
              onReconnect={reconnect}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Overview Stats */}
        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard
            title="Redis Memory"
            value={data?.redis?.memory?.used_memory_human || '-'}
            subtitle={`Peak: ${data?.redis?.memory?.used_memory_peak_human || '-'}`}
            color="blue"
          />
          <StatCard
            title="Connected Clients"
            value={data?.redis?.clients?.connected_clients ?? '-'}
            subtitle={`Blocked: ${data?.redis?.clients?.blocked_clients ?? 0}`}
            color="green"
          />
          <StatCard
            title="Stream Length"
            value={data?.taskiq?.stream?.length ?? '-'}
            subtitle={`Pending: ${data?.taskiq?.pending?.count ?? 0}`}
            color="purple"
          />
          <StatCard
            title="Active Workers"
            value={data?.workers?.summary?.active ?? '-'}
            subtitle={`Total: ${data?.workers?.summary?.total ?? 0}`}
            color="yellow"
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Redis Stats */}
          <div className="rounded-lg bg-white p-6 shadow">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Redis Statistics</h2>
            <RedisStats data={data?.redis} />
          </div>

          {/* Queue Status */}
          <div className="rounded-lg bg-white p-6 shadow">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">TaskIQ Queue</h2>
            <QueueStatus data={data?.taskiq} />
          </div>

          {/* Worker List */}
          <div className="rounded-lg bg-white p-6 shadow">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Workers</h2>
            <WorkerList data={data?.workers} />
          </div>

          {/* Task History */}
          <div className="rounded-lg bg-white p-6 shadow">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Task History</h2>
            <TaskHistory />
          </div>
        </div>
      </main>
    </div>
  )
}
