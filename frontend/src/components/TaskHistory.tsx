import { useState, useEffect } from 'react'

interface Task {
  id: string
  timestamp: string
  data: {
    task_name?: string
    task_id?: string
    [key: string]: unknown
  }
}

interface TasksResponse {
  tasks: Task[]
  count: number
  filter: { task_name: string } | null
}

function formatTimestamp(timestamp: string | null | undefined): string {
  if (!timestamp) return '-'
  try {
    const date = new Date(timestamp)
    return date.toLocaleString()
  } catch {
    return timestamp
  }
}

export default function TaskHistory() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const [taskTypes, setTaskTypes] = useState<string[]>([])

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        setLoading(true)
        const url = filter
          ? `/api/tasks?count=50&task_name=${encodeURIComponent(filter)}`
          : '/api/tasks?count=50'
        const response = await fetch(url)
        if (!response.ok) throw new Error('Failed to fetch tasks')
        const data: TasksResponse = await response.json()
        setTasks(data.tasks)
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load tasks')
      } finally {
        setLoading(false)
      }
    }

    const fetchStats = async () => {
      try {
        const response = await fetch('/api/tasks/stats')
        if (!response.ok) return
        const data = await response.json()
        if (data.by_type) {
          setTaskTypes(Object.keys(data.by_type).sort())
        }
      } catch {
        // Ignore stats errors
      }
    }

    fetchTasks()
    fetchStats()

    // Refresh every 10 seconds
    const interval = setInterval(fetchTasks, 10000)
    return () => clearInterval(interval)
  }, [filter])

  if (loading && tasks.length === 0) {
    return <div className="text-gray-500">Loading...</div>
  }

  if (error) {
    return <div className="text-red-500">{error}</div>
  }

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex gap-2">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
        >
          <option value="">All Task Types</option>
          {taskTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      {/* Task List */}
      <div className="max-h-64 overflow-y-auto">
        {tasks.length > 0 ? (
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b text-left text-gray-500">
                <th className="pb-2">Task</th>
                <th className="pb-2 text-right">Time</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task, index) => (
                <tr key={task.id || index} className="border-b border-gray-100">
                  <td className="py-2">
                    <div className="font-mono text-xs text-blue-600">
                      {task.data?.task_name || 'Unknown'}
                    </div>
                    <div
                      className="max-w-[200px] truncate text-xs text-gray-400"
                      title={task.id}
                    >
                      {task.id}
                    </div>
                  </td>
                  <td className="py-2 text-right text-xs text-gray-500">
                    {formatTimestamp(task.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="py-4 text-center text-gray-500">
            {filter ? 'No matching tasks' : 'No tasks found'}
          </div>
        )}
      </div>

      {/* Refresh indicator */}
      <div className="text-xs text-gray-400">
        Showing {tasks.length} tasks {filter && `(filtered: ${filter})`}
      </div>
    </div>
  )
}
