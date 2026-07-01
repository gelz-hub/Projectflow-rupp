'use client'

import { io, type Socket } from 'socket.io-client'

let socket: Socket | null = null

export function getSocket(): Socket | null {
  if (typeof window === 'undefined') return null
  if (socket) return socket

  // Connect directly to the chat service (port 3001) — cross-origin is allowed by socket.io CORS config
  socket = io('http://localhost:3001', {
    path: '/socket.io/',
    transports: ['polling', 'websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 10,
  })

  socket.on('connect', () => {
    console.log('[socket] connected:', socket?.id)
  })
  socket.on('disconnect', (reason) => {
    console.log('[socket] disconnected:', reason)
  })
  socket.on('connect_error', (err) => {
    console.error('[socket] connect error:', err.message)
  })

  return socket
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}

