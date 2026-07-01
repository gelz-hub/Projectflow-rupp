import { createServer } from 'http'
import { Server } from 'socket.io'
import { PrismaClient } from '/home/z/my-project/node_modules/@prisma/client'

const PORT = 3001
const db = new PrismaClient()

const httpServer = createServer((req, res) => {
  // Health check
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ ok: true, service: 'rupp-chat', port: PORT }))
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/plain' })
  res.end('RUPP Chat Service — socket.io on port ' + PORT)
})

const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  path: '/socket.io/',
})

// Track online users: userId -> socketIds[]
const onlineUsers = new Map<string, Set<string>>()

io.on('connection', (socket) => {
  console.log('[chat] connected:', socket.id)

  // Client sends: { userId, name }
  socket.on('user:join', (payload: { userId: string; name: string }) => {
    const { userId } = payload
    socket.data.userId = userId
    socket.join(`user:${userId}`)

    if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set())
    onlineUsers.get(userId)!.add(socket.id)

    // Broadcast online status
    io.emit('user:online', { userId })
    console.log('[chat] user joined:', userId, 'online:', onlineUsers.size)
  })

  // Client sends a message: { conversationId, senderId, senderName, senderAvatar, body }
  socket.on('message:send', async (payload: {
    conversationId: string
    senderId: string
    senderName: string
    senderAvatar: string | null
    body: string
  }) => {
    try {
      // Persist to DB
      const msg = await db.message.create({
        data: {
          conversationId: payload.conversationId,
          senderId: payload.senderId,
          senderName: payload.senderName,
          senderAvatar: payload.senderAvatar,
          body: payload.body,
        },
      })

      // Update conversation's lastMessage
      await db.conversation.update({
        where: { id: payload.conversationId },
        data: {
          lastMessage: payload.body,
          lastMessageAt: msg.createdAt,
          lastSenderId: payload.senderId,
        },
      })

      // Fetch conversation to get participants
      const conv = await db.conversation.findUnique({ where: { id: payload.conversationId } })
      if (conv) {
        const participants = JSON.parse(conv.participants) as { id: string }[]
        // Emit to each participant's room
        participants.forEach((p) => {
          io.to(`user:${p.id}`).emit('message:receive', {
            id: msg.id,
            conversationId: payload.conversationId,
            senderId: payload.senderId,
            senderName: payload.senderName,
            senderAvatar: payload.senderAvatar,
            body: payload.body,
            createdAt: msg.createdAt.toISOString(),
          })
        })
      }

      console.log('[chat] message sent in:', payload.conversationId, 'from:', payload.senderId)
    } catch (e) {
      console.error('[chat] message:send error:', e)
      socket.emit('error', { message: 'Failed to send message' })
    }
  })

  // Typing indicator: { conversationId, userId, name, isTyping }
  socket.on('typing', (payload: { conversationId: string; userId: string; name: string; isTyping: boolean }) => {
    socket.broadcast.emit('typing', payload)
  })

  // Mark messages as read: { conversationId, userId }
  socket.on('message:read', async (payload: { conversationId: string; userId: string }) => {
    try {
      await db.message.updateMany({
        where: { conversationId: payload.conversationId, read: false, NOT: { senderId: payload.userId } },
        data: { read: true },
      })
      io.emit('message:readUpdate', payload)
    } catch (e) {
      console.error('[chat] message:read error:', e)
    }
  })

  socket.on('disconnect', () => {
    const userId = socket.data.userId
    if (userId && onlineUsers.has(userId)) {
      onlineUsers.get(userId)!.delete(socket.id)
      if (onlineUsers.get(userId)!.size === 0) {
        onlineUsers.delete(userId)
        io.emit('user:offline', { userId })
        console.log('[chat] user offline:', userId)
      }
    }
    console.log('[chat] disconnected:', socket.id)
  })
})

httpServer.listen(PORT, () => {
  console.log(`🚀 RUPP Chat Service running on http://localhost:${PORT}`)
  console.log(`   Socket.IO path: /socket.io/`)
})
