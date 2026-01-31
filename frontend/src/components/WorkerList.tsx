interface Worker {
  name: string
  pending: number
  idle: number
  idle_seconds: number
  status: 'active' | 'stale_recent' | 'stale_old' | 'recovery'
}

interface WorkersData {
  summary?: {
    total: number
    active: number
    stale_recent: number
    stale_old: number
    recovery: number
    total_pending: number
  }
  list?: Worker[]
}

function formatIdleTime(seconds: number): string {
  if (seconds < 60) {
    return `${Math.floor(seconds)}s`
  }
  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m`
  }
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`
}

function StatusBadge({ status }: { status: Worker['status'] }) {
  const styles = {
    active: 'bg-green-100 text-green-800',
    stale_recent: 'bg-yellow-100 text-yellow-800',
    stale_old: 'bg-red-100 text-red-800',
    recovery: 'bg-blue-100 text-blue-800',
  }

  const labels = {
    active: 'Active',
    stale_recent: 'Stale (Recent)',
    stale_old: 'Stale (Old)',
    recovery: 'Recovery',
  }

  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${styles[status]}`}>
      {labels[status]}
    </span>
  )
}

export default function WorkerList({ data }: { data?: WorkersData }) {
  if (!data) {
    return <div className="text-gray-500">Loading...</div>
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-4 gap-2 text-center text-sm">
        <div className="rounded bg-green-50 p-2">
          <div className="text-lg font-bold text-green-700">
            {data.summary?.active || 0}
          </div>
          <div className="text-xs text-gray-500">Active</div>
        </div>
        <div className="rounded bg-yellow-50 p-2">
          <div className="text-lg font-bold text-yellow-700">
            {data.summary?.stale_recent || 0}
          </div>
          <div className="text-xs text-gray-500">Stale</div>
        </div>
        <div className="rounded bg-blue-50 p-2">
          <div className="text-lg font-bold text-blue-700">
            {data.summary?.recovery || 0}
          </div>
          <div className="text-xs text-gray-500">Recovery</div>
        </div>
        <div className="rounded bg-purple-50 p-2">
          <div className="text-lg font-bold text-purple-700">
            {data.summary?.total_pending || 0}
          </div>
          <div className="text-xs text-gray-500">Pending</div>
        </div>
      </div>

      {/* Worker List */}
      <div className="max-h-64 overflow-y-auto">
        {data.list && data.list.length > 0 ? (
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b text-left text-gray-500">
                <th className="pb-2">Name</th>
                <th className="pb-2 text-right">Idle</th>
                <th className="pb-2 text-right">Pending</th>
                <th className="pb-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.list.map((worker, index) => (
                <tr key={index} className="border-b border-gray-100">
                  <td className="py-2">
                    <span
                      className="block max-w-[120px] truncate font-mono text-xs"
                      title={worker.name}
                    >
                      {worker.name}
                    </span>
                  </td>
                  <td className="py-2 text-right text-gray-500">
                    {formatIdleTime(worker.idle_seconds)}
                  </td>
                  <td className="py-2 text-right">
                    <span
                      className={
                        worker.pending > 0 ? 'font-semibold text-yellow-600' : ''
                      }
                    >
                      {worker.pending}
                    </span>
                  </td>
                  <td className="py-2 text-right">
                    <StatusBadge status={worker.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="py-4 text-center text-gray-500">No workers found</div>
        )}
      </div>
    </div>
  )
}
