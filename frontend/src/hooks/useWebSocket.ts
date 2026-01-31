import { useState, useEffect, useCallback, useRef } from 'react'

interface MonitorData {
  redis: {
    server: {
      redis_version: string
      uptime_in_seconds: number
      uptime_in_days: number
    }
    memory: {
      used_memory: number
      used_memory_human: string
      used_memory_peak_human: string
      used_memory_rss_human: string
      mem_fragmentation_ratio: number
    }
    clients: {
      connected_clients: number
      blocked_clients: number
    }
    stats: {
      total_connections_received: number
      total_commands_processed: number
      instantaneous_ops_per_sec: number
      keyspace_hits: number
      keyspace_misses: number
    }
    keyspace: Record<string, { keys: number; expires: number; avg_ttl: number }>
  }
  taskiq: {
    stream: {
      length: number
      groups: number
      last_entry: {
        id: string
        timestamp: string
        data: Record<string, unknown>
      } | null
    }
    pending: {
      count: number
      consumers: { name: string; pending: number }[]
    }
  }
  workers: {
    summary: {
      total: number
      active: number
      stale_recent: number
      stale_old: number
      recovery: number
      total_pending: number
    }
    list: {
      name: string
      pending: number
      idle: number
      idle_seconds: number
      status: 'active' | 'stale_recent' | 'stale_old' | 'recovery'
    }[]
  }
}

interface UseWebSocketReturn {
  data: MonitorData | null
  isConnected: boolean
  error: string | null
  reconnect: () => void
}

export function useWebSocket(url: string): UseWebSocketReturn {
  const [data, setData] = useState<MonitorData | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<number | null>(null)

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return
    }

    try {
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => {
        setIsConnected(true)
        setError(null)
      }

      ws.onmessage = (event) => {
        try {
          const parsedData = JSON.parse(event.data) as MonitorData
          setData(parsedData)
        } catch {
          console.error('Failed to parse WebSocket message')
        }
      }

      ws.onerror = () => {
        setError('WebSocket connection error')
        setIsConnected(false)
      }

      ws.onclose = () => {
        setIsConnected(false)
        // Auto-reconnect after 3 seconds
        reconnectTimeoutRef.current = window.setTimeout(() => {
          connect()
        }, 3000)
      }
    } catch {
      setError('Failed to connect to WebSocket')
      setIsConnected(false)
    }
  }, [url])

  const reconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
    }
    if (wsRef.current) {
      wsRef.current.close()
    }
    connect()
  }, [connect])

  useEffect(() => {
    connect()

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [connect])

  return { data, isConnected, error, reconnect }
}
