interface TaskIQData {
  stream?: {
    length: number
    groups: number
    last_entry: {
      id: string
      timestamp: string
      data: Record<string, unknown>
    } | null
  }
  pending?: {
    count: number
    consumers: { name: string; pending: number }[]
  }
}

function formatTimestamp(timestamp: string | null | undefined): string {
  if (!timestamp) return '-'
  try {
    const date = new Date(timestamp)
    return date.toLocaleTimeString()
  } catch {
    return timestamp
  }
}

export default function QueueStatus({ data }: { data?: TaskIQData }) {
  if (!data) {
    return <div className="text-gray-500">Loading...</div>
  }

  const lastTask = data.stream?.last_entry?.data
  const taskName = lastTask?.task_name as string || 'Unknown'

  return (
    <div className="space-y-4">
      {/* Stream Info */}
      <div className="rounded bg-purple-50 p-3">
        <div className="text-sm font-medium text-gray-600">Stream Status</div>
        <div className="mt-1 grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-gray-500">Length:</span>{' '}
            <span className="font-semibold text-purple-700">
              {data.stream?.length?.toLocaleString() || 0}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Groups:</span>{' '}
            <span>{data.stream?.groups || 0}</span>
          </div>
        </div>
      </div>

      {/* Pending Messages */}
      <div className={`rounded p-3 ${(data.pending?.count || 0) > 0 ? 'bg-yellow-50' : 'bg-green-50'}`}>
        <div className="text-sm font-medium text-gray-600">Pending Messages</div>
        <div className="mt-1">
          <div className="text-2xl font-bold">
            {data.pending?.count || 0}
          </div>
          {data.pending?.consumers && data.pending.consumers.length > 0 && (
            <div className="mt-2 space-y-1 text-sm">
              {data.pending.consumers.map((consumer) => (
                <div key={consumer.name} className="flex justify-between">
                  <span className="truncate text-gray-500" title={consumer.name}>
                    {consumer.name.length > 20
                      ? `${consumer.name.substring(0, 20)}...`
                      : consumer.name}
                  </span>
                  <span className="font-mono">{consumer.pending}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Last Task */}
      <div className="rounded bg-gray-50 p-3">
        <div className="text-sm font-medium text-gray-600">Last Task</div>
        {data.stream?.last_entry ? (
          <div className="mt-1 space-y-1 text-sm">
            <div>
              <span className="text-gray-500">Name:</span>{' '}
              <span className="font-mono text-blue-600">{taskName}</span>
            </div>
            <div>
              <span className="text-gray-500">ID:</span>{' '}
              <span className="font-mono text-xs">
                {data.stream.last_entry.id}
              </span>
            </div>
            <div>
              <span className="text-gray-500">Time:</span>{' '}
              <span>{formatTimestamp(data.stream.last_entry.timestamp)}</span>
            </div>
          </div>
        ) : (
          <div className="mt-1 text-sm text-gray-500">No tasks in queue</div>
        )}
      </div>
    </div>
  )
}
