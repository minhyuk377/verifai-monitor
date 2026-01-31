interface RedisData {
  server?: {
    redis_version: string
    uptime_in_seconds: number
    uptime_in_days: number
  }
  memory?: {
    used_memory: number
    used_memory_human: string
    used_memory_peak_human: string
    used_memory_rss_human: string
    mem_fragmentation_ratio: number
  }
  clients?: {
    connected_clients: number
    blocked_clients: number
  }
  stats?: {
    total_connections_received: number
    total_commands_processed: number
    instantaneous_ops_per_sec: number
    keyspace_hits: number
    keyspace_misses: number
  }
  keyspace?: Record<string, { keys: number; expires: number; avg_ttl: number }>
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}m`
}

function formatNumber(num: number): string {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1)}M`
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1)}K`
  }
  return num.toString()
}

export default function RedisStats({ data }: { data?: RedisData }) {
  if (!data) {
    return <div className="text-gray-500">Loading...</div>
  }

  const hitRate = data.stats
    ? (
        (data.stats.keyspace_hits /
          (data.stats.keyspace_hits + data.stats.keyspace_misses || 1)) *
        100
      ).toFixed(1)
    : '0'

  return (
    <div className="space-y-4">
      {/* Server Info */}
      <div className="rounded bg-gray-50 p-3">
        <div className="text-sm font-medium text-gray-600">Server</div>
        <div className="mt-1 grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-gray-500">Version:</span>{' '}
            <span className="font-mono">{data.server?.redis_version || '-'}</span>
          </div>
          <div>
            <span className="text-gray-500">Uptime:</span>{' '}
            <span>{formatUptime(data.server?.uptime_in_seconds || 0)}</span>
          </div>
        </div>
      </div>

      {/* Memory */}
      <div className="rounded bg-blue-50 p-3">
        <div className="text-sm font-medium text-gray-600">Memory</div>
        <div className="mt-1 grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-gray-500">Used:</span>{' '}
            <span className="font-semibold">{data.memory?.used_memory_human || '-'}</span>
          </div>
          <div>
            <span className="text-gray-500">Peak:</span>{' '}
            <span>{data.memory?.used_memory_peak_human || '-'}</span>
          </div>
          <div>
            <span className="text-gray-500">RSS:</span>{' '}
            <span>{data.memory?.used_memory_rss_human || '-'}</span>
          </div>
          <div>
            <span className="text-gray-500">Frag Ratio:</span>{' '}
            <span>{data.memory?.mem_fragmentation_ratio?.toFixed(2) || '-'}</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="rounded bg-green-50 p-3">
        <div className="text-sm font-medium text-gray-600">Statistics</div>
        <div className="mt-1 grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-gray-500">Ops/sec:</span>{' '}
            <span className="font-semibold">
              {formatNumber(data.stats?.instantaneous_ops_per_sec || 0)}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Hit Rate:</span>{' '}
            <span className="font-semibold">{hitRate}%</span>
          </div>
          <div>
            <span className="text-gray-500">Connections:</span>{' '}
            <span>{formatNumber(data.stats?.total_connections_received || 0)}</span>
          </div>
          <div>
            <span className="text-gray-500">Commands:</span>{' '}
            <span>{formatNumber(data.stats?.total_commands_processed || 0)}</span>
          </div>
        </div>
      </div>

      {/* Keyspace */}
      {data.keyspace && Object.keys(data.keyspace).length > 0 && (
        <div className="rounded bg-purple-50 p-3">
          <div className="text-sm font-medium text-gray-600">Keyspace</div>
          <div className="mt-1 space-y-1 text-sm">
            {Object.entries(data.keyspace).map(([db, info]) => (
              <div key={db} className="flex justify-between">
                <span className="text-gray-500">{db}:</span>
                <span>
                  {typeof info === 'object' ? `${info.keys} keys` : String(info)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
