'use client'

import { io, type Socket } from 'socket.io-client'

let socket: Socket | null = null

// The optional real-time chat mini-service. Its origin is configured via
// NEXT_PUBLIC_CHAT_URL — when that is not set (the default), there is no socket
// at all and messaging runs over plain HTTP with short polling (see messages.tsx).
// This avoids the hardcoded `http://localhost:3001` that 404'd on every deploy
// and triggered a mixed-content block on HTTPS.
const CHAT_URL = process.env.NEXT_PUBLIC_CHAT_URL

export function getSocket(): Socket | null {
  if (typeof window === 'undefined') return null
  if (!CHAT_URL) return null
  if (socket) return socket

  socket = io(CHAT_URL, {
    path: '/socket.io/',
    transports: ['polling', 'websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 10,
  })

  socket.on('connect_error', (err) => {
    console.warn('[socket] chat service unreachable, falling back to HTTP:', err.message)
  })

  return socket
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}

