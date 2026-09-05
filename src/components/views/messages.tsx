'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MessageSquare, Send, ArrowLeft, Search,
  CheckCheck, Paperclip, Mic, Play, Pause, Trash2, Download, FileText,
  Loader2, X,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { getSocket } from '@/lib/socket'
import { useFetch } from '@/hooks/use-fetch'
import { useAudioRecorder, blobToBase64, formatDuration } from '@/hooks/use-audio-recorder'
import { cn, parseJson } from '@/lib/utils'
import { format, isToday, isYesterday } from 'date-fns'
import { toast } from 'sonner'

const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50 MB
const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'txt', 'csv', 'json'])

function getFileExt(name: string): string {
  return name.split('.').pop()?.toLowerCase() || ''
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

interface FileMetadata {
  url: string
  originalName: string
  fileName: string
  size: number
  sizeLabel: string
  mimeType: string
  extension: string
  isImage: boolean
}

interface Participant { id: string; name: string; avatar: string; role: string }
interface Conversation {
  id: string; type: string; title: string | null
  participants: string; lastMessage: string | null
  lastMessageAt: string | null; lastSenderId: string | null
}
interface ChatMessage {
  id: string; conversationId: string; senderId: string
  senderName: string; senderAvatar: string | null
  body: string; read: boolean; createdAt: string
}

function timeLabel(iso: string): string {
  const d = new Date(iso)
  if (isToday(d)) return format(d, 'h:mm a')
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'MMM d')
}

function fullTime(iso: string): string {
  return format(new Date(iso), 'MMM d, yyyy · h:mm a')
}

export function MessagesView() {
  const { user, activeConversationId } = useAppStore()
  const [activeConvId, setActiveConvId] = React.useState<string | null>(null)
  const [draft, setDraft] = React.useState('')
  const [liveMessages, setLiveMessages] = React.useState<ChatMessage[]>([])
  const [typingUser, setTypingUser] = React.useState<{ name: string } | null>(null)
  const [onlineUsers, setOnlineUsers] = React.useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = React.useState('')
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const typingTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const recorder = useAudioRecorder()
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [uploadProgress, setUploadProgress] = React.useState<{ name: string; progress: number } | null>(null)
  const [pendingFile, setPendingFile] = React.useState<{ metadata: FileMetadata; previewUrl: string } | null>(null)

  // Sync activeConversationId from store (set by profile Message button)
  React.useEffect(() => {
    if (activeConversationId) {
      setActiveConvId(activeConversationId)
      useAppStore.setState({ activeConversationId: null })
    }
  }, [activeConversationId])

  // Fetch conversations for this user
  const { data: convData, refetch: refetchConvs } = useFetch<{ items: Conversation[] }>(
    user ? `/api/conversations?userId=${user.id}` : null
  )
  const conversations = convData?.items ?? []

  // Fetch messages for the active conversation
  const { data: msgData } = useFetch<{ item: Conversation; messages: ChatMessage[] }>(
    activeConvId ? `/api/conversations/${activeConvId}` : null,
    [activeConvId]
  )

  // Sync fetched messages with live state
  React.useEffect(() => {
    if (msgData?.messages) {
      setLiveMessages(msgData.messages)
    }
  }, [msgData])

  // Receive-side polling for the open conversation. Without this, when the
  // socket service isn't running you can send but never see the other side's
  // replies until a full page refresh. 4s is responsive enough for a demo and
  // cheap (one indexed query).
  React.useEffect(() => {
    if (!activeConvId) return
    let cancelled = false
    const poll = async () => {
      try {
        const r = await fetch(`/api/conversations/${activeConvId}`)
        if (!r.ok) return
        const j = await r.json()
        if (!cancelled && Array.isArray(j.messages)) {
          setLiveMessages((prev) => {
            if (j.messages.length !== prev.length) {
              refetchConvs()
              return j.messages
            }
            return prev
          })
        }
      } catch {
        /* transient — try again next tick */
      }
    }
    const t = setInterval(poll, 4000)
    return () => {
      cancelled = true
      clearInterval(t)
    }
  }, [activeConvId])

  // Socket setup
  React.useEffect(() => {
    if (!user) return
    const socket = getSocket()
    if (!socket) return

    socket.connect()
    socket.emit('user:join', { userId: user.id, name: user.name })

    const onReceive = (msg: ChatMessage) => {
      if (msg.conversationId === activeConvId) {
        setLiveMessages((prev) => [...prev, msg])
        // Mark as read immediately since we're viewing it
        socket.emit('message:read', { conversationId: activeConvId, userId: user.id })
      } else {
        toast.success(`New message from ${msg.senderName}`, { description: msg.body.substring(0, 60) })
      }
      refetchConvs()
    }

    const onTyping = (payload: { conversationId: string; userId: string; name: string; isTyping: boolean }) => {
      if (payload.conversationId === activeConvId && payload.userId !== user.id) {
        setTypingUser(payload.isTyping ? { name: payload.name } : null)
      }
    }

    const onOnline = (payload: { userId: string }) => {
      setOnlineUsers((prev) => new Set(prev).add(payload.userId))
    }
    const onOffline = (payload: { userId: string }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev)
        next.delete(payload.userId)
        return next
      })
    }

    const onReadUpdate = (payload: { conversationId: string; userId: string }) => {
      if (payload.conversationId === activeConvId) {
        setLiveMessages((prev) => prev.map((m) => m.senderId !== payload.userId ? { ...m, read: true } : m))
      }
    }

    socket.on('message:receive', onReceive)
    socket.on('typing', onTyping)
    socket.on('user:online', onOnline)
    socket.on('user:offline', onOffline)
    socket.on('message:readUpdate', onReadUpdate)

    return () => {
      socket.off('message:receive', onReceive)
      socket.off('typing', onTyping)
      socket.off('user:online', onOnline)
      socket.off('user:offline', onOffline)
      socket.off('message:readUpdate', onReadUpdate)
    }
  }, [user, activeConvId, refetchConvs])

  // Auto-scroll to bottom on new messages
  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [liveMessages, typingUser])

  // Mark as read when opening a conversation
  React.useEffect(() => {
    if (activeConvId && user) {
      const socket = getSocket()
      socket?.emit('message:read', { conversationId: activeConvId, userId: user.id })
    }
  }, [activeConvId, user])

  const send = () => {
    if (!draft.trim() || !user || !activeConvId) return
    const body = draft.trim()
    setDraft('')

    const socket = getSocket()
    const canUseSocket = socket?.connected

    if (canUseSocket) {
      // Real-time path: emit via socket.io (server persists + broadcasts)
      socket!.emit('message:send', {
        conversationId: activeConvId,
        senderId: user.id,
        senderName: user.name,
        senderAvatar: user.avatar,
        body,
      })
      socket!.emit('typing', { conversationId: activeConvId, userId: user.id, name: user.name, isTyping: false })
    } else {
      // Fallback: POST via REST API, then optimistically add to local state
      fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeConvId,
          senderId: user.id,
          senderName: user.name,
          senderAvatar: user.avatar,
          body,
        }),
      })
        .then((r) => r.json())
        .then((msg) => {
          if (msg.item) {
            setLiveMessages((prev) => [...prev, msg.item])
            refetchConvs()
          }
        })
        .catch(() => toast.error('Failed to send message'))
    }
    setTypingUser(null)
  }

  const sendVoiceMessage = async () => {
    if (!user || !activeConvId || !recorder.audioBlob) return
    try {
      const base64 = await blobToBase64(recorder.audioBlob)
      const audioBody = `__audio:${base64}`

      const socket = getSocket()
      const canUseSocket = socket?.connected

      if (canUseSocket) {
        socket!.emit('message:send', {
          conversationId: activeConvId,
          senderId: user.id,
          senderName: user.name,
          senderAvatar: user.avatar,
          body: audioBody,
        })
      } else {
        const res = await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId: activeConvId,
            senderId: user.id,
            senderName: user.name,
            senderAvatar: user.avatar,
            body: audioBody,
          }),
        })
        const data = await res.json()
        if (data.item) {
          setLiveMessages((prev) => [...prev, data.item])
          refetchConvs()
        }
      }

      recorder.reset()
      toast.success('Voice message sent')
    } catch (e) {
      toast.error('Failed to send voice message')
      console.error(e)
    }
  }

  // ===== File upload =====

  const onPickFile = () => {
    fileInputRef.current?.click()
  }

  const onFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return
    // Reset input so the same file can be selected again
    e.target.value = ''

    // Validate extension
    const ext = getFileExt(file.name)
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      toast.error(`File type .${ext} not allowed`, {
        description: 'Supported: JPG, PNG, WEBP, GIF, PDF, DOC, DOCX, XLSX, PPTX, ZIP, TXT, CSV, JSON',
      })
      return
    }

    // Validate size
    if (file.size > MAX_FILE_SIZE) {
      toast.error('File too large', {
        description: `Maximum size is ${formatFileSize(MAX_FILE_SIZE)}. Your file is ${formatFileSize(file.size)}.`,
      })
      return
    }

    // Upload with progress
    setUploadProgress({ name: file.name, progress: 0 })

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('senderId', user.id)

      // Use XMLHttpRequest for progress tracking
      const result = await new Promise<FileMetadata>((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', '/api/upload')
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            setUploadProgress({ name: file.name, progress: Math.round((ev.loaded / ev.total) * 100) })
          }
        }
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            const data = JSON.parse(xhr.responseText)
            resolve(data.file)
          } else {
            const data = JSON.parse(xhr.responseText || '{}')
            reject(new Error(data.error || 'Upload failed'))
          }
        }
        xhr.onerror = () => reject(new Error('Network error'))
        xhr.send(formData)
      })

      // Create preview URL for images
      const previewUrl = result.isImage ? result.url : ''
      setPendingFile({ metadata: result, previewUrl })
      setUploadProgress(null)
      toast.success('File uploaded — review and send')
    } catch (err) {
      setUploadProgress(null)
      toast.error('Upload failed', { description: err instanceof Error ? err.message : 'Unknown error' })
    }
  }

  const sendFileMessage = async () => {
    if (!user || !activeConvId || !pendingFile) return
    const { metadata } = pendingFile
    const body = `__file:${JSON.stringify(metadata)}`

    const socket = getSocket()
    const canUseSocket = socket?.connected

    if (canUseSocket) {
      socket!.emit('message:send', {
        conversationId: activeConvId,
        senderId: user.id,
        senderName: user.name,
        senderAvatar: user.avatar,
        body,
      })
    } else {
      try {
        const res = await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId: activeConvId,
            senderId: user.id,
            senderName: user.name,
            senderAvatar: user.avatar,
            body,
          }),
        })
        const data = await res.json()
        if (data.item) {
          setLiveMessages((prev) => [...prev, data.item])
          refetchConvs()
        }
      } catch {
        toast.error('Failed to send file message')
      }
    }

    setPendingFile(null)
  }

  const cancelPendingFile = () => {
    setPendingFile(null)
  }

  const onDraftChange = (v: string) => {
    setDraft(v)
    if (!user || !activeConvId) return
    const socket = getSocket()
    if (!socket) return

    socket.emit('typing', { conversationId: activeConvId, userId: user.id, name: user.name, isTyping: true })
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing', { conversationId: activeConvId, userId: user.id, name: user.name, isTyping: false })
    }, 2000)
  }

  const activeConv = conversations.find((c) => c.id === activeConvId)
  const activeParticipants = activeConv ? parseJson<Participant[]>(activeConv.participants, []) : []
  const otherParticipants = activeParticipants.filter((p) => p.id !== user?.id)
  const otherUser = otherParticipants[0]
  const isOtherOnline = otherUser ? onlineUsers.has(otherUser.id) : false

  const filteredConvs = conversations.filter((c) => {
    if (!searchQuery) return true
    const parts = parseJson<Participant[]>(c.participants, [])
    return parts.some((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
  })

  const unreadCount = (conv: Conversation) => {
    // Approximate: if last sender isn't me and lastMessageAt is recent
    if (conv.lastSenderId !== user?.id && conv.lastMessage) return 1
    return 0
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 lg:py-8">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
          <MessageSquare className="h-3.5 w-3.5 text-primary" />
          <span>Direct messages</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Messages</h1>
      </motion.div>

      <Card className="overflow-hidden h-[calc(100vh-220px)] min-h-[500px]">
        <div className="grid grid-cols-1 sm:grid-cols-[320px_1fr] h-full">
          {/* Conversation list */}
          <div className={cn('border-r border-border/40 flex flex-col', activeConvId && 'hidden sm:flex')}>
            <div className="p-3 border-b border-border/40">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search conversations…"
                  className="pl-8 h-9 text-sm"
                />
              </div>
            </div>
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-1">
                {filteredConvs.length === 0 && (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    No conversations yet.
                  </div>
                )}
                {filteredConvs.map((conv) => {
                  const parts = parseJson<Participant[]>(conv.participants, [])
                  const others = parts.filter((p) => p.id !== user?.id)
                  const other = others[0]
                  const isActive = conv.id === activeConvId
                  const unread = unreadCount(conv)
                  return (
                    <button
                      key={conv.id}
                      onClick={() => setActiveConvId(conv.id)}
                      className={cn(
                        'w-full flex items-center gap-3 p-2.5 rounded-lg text-left transition-colors',
                        isActive ? 'bg-primary/10' : 'hover:bg-muted/60'
                      )}
                    >
                      <div className="relative shrink-0">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={other?.avatar} />
                          <AvatarFallback>{other?.name?.[0]}</AvatarFallback>
                        </Avatar>
                        {onlineUsers.has(other?.id) && (
                          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-background" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-sm truncate">{other?.name || 'Unknown'}</span>
                          {conv.lastMessageAt && (
                            <span className="text-[10px] text-muted-foreground shrink-0">
                              {timeLabel(conv.lastMessageAt)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-muted-foreground truncate">
                            {conv.lastSenderId === user?.id && 'You: '}
                            {conv.lastMessage || 'No messages yet'}
                          </span>
                          {unread > 0 && (
                            <span className="h-4 min-w-4 px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-bold grid place-items-center shrink-0">
                              {unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </ScrollArea>
          </div>

          {/* Chat thread */}
          <div className={cn('flex flex-col', !activeConvId && 'hidden sm:flex')}>
            {!activeConvId ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary grid place-items-center mb-4">
                  <MessageSquare className="h-8 w-8" />
                </div>
                <h3 className="font-semibold text-lg">Select a conversation</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                  Choose a conversation from the left to start messaging. Your messages are delivered in real time.
                </p>
              </div>
            ) : (
              <>
                {/* Chat header */}
                <div className="flex items-center gap-3 p-3 border-b border-border/40">
                  <Button variant="ghost" size="icon" className="sm:hidden h-8 w-8" onClick={() => setActiveConvId(null)}>
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <div className="relative">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={otherUser?.avatar} />
                      <AvatarFallback>{otherUser?.name?.[0]}</AvatarFallback>
                    </Avatar>
                    {isOtherOnline && (
                      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-background" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{otherUser?.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {isOtherOnline ? (
                        <span className="text-success">● Online</span>
                      ) : (
                        <span>Offline</span>
                      )}
                      {otherUser?.role && <span> · {otherUser.role.toLowerCase()}</span>}
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-2 bg-muted/20">
                  {liveMessages.map((msg, i) => {
                    const isMine = msg.senderId === user?.id
                    const showAvatar = !isMine && (i === 0 || liveMessages[i - 1].senderId !== msg.senderId)
                    const isAudio = msg.body.startsWith('__audio:')
                    const audioData = isAudio ? msg.body.substring(8) : null
                    const isFile = msg.body.startsWith('__file:')
                    const fileMetadata = isFile ? (() => { try { return JSON.parse(msg.body.substring(7)) as FileMetadata } catch { return null } })() : null
                    return (
                      <div key={msg.id} className={cn('flex gap-2', isMine ? 'justify-end' : 'justify-start')}>
                        {!isMine && (
                          <div className="w-7 shrink-0">
                            {showAvatar && (
                              <Avatar className="h-7 w-7"><AvatarImage src={msg.senderAvatar || undefined} /><AvatarFallback>{msg.senderName[0]}</AvatarFallback></Avatar>
                            )}
                          </div>
                        )}
                        <div className={cn('max-w-[75%] sm:max-w-[60%]')}>
                          {isAudio ? (
                            <AudioMessage audioData={audioData!} isMine={isMine} title={fullTime(msg.createdAt)} />
                          ) : isFile && fileMetadata ? (
                            fileMetadata.isImage ? (
                              <ImageMessage metadata={fileMetadata} isMine={isMine} title={fullTime(msg.createdAt)} />
                            ) : (
                              <FileMessage metadata={fileMetadata} isMine={isMine} title={fullTime(msg.createdAt)} />
                            )
                          ) : (
                            <div
                              className={cn(
                                'px-3 py-2 rounded-2xl text-sm',
                                isMine
                                  ? 'bg-primary text-primary-foreground rounded-br-md'
                                  : 'bg-card border border-border/40 rounded-bl-md'
                              )}
                              title={fullTime(msg.createdAt)}
                            >
                              {msg.body}
                            </div>
                          )}
                          <div className={cn('flex items-center gap-1 mt-0.5 text-[10px] text-muted-foreground', isMine ? 'justify-end' : 'justify-start')}>
                            <span>{timeLabel(msg.createdAt)}</span>
                            {isMine && (msg.read ? <CheckCheck className="h-3 w-3 text-primary" /> : <CheckCheck className="h-3 w-3" />)}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  <AnimatePresence>
                    {typingUser && (
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex gap-2 items-end"
                      >
                        <Avatar className="h-7 w-7"><AvatarFallback>{typingUser.name[0]}</AvatarFallback></Avatar>
                        <div className="px-3 py-2 rounded-2xl rounded-bl-md bg-card border border-border/40">
                          <div className="flex gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Composer — always show unless messaging yourself */}
                {otherUser?.id === user?.id ? (
                  <div className="p-4 border-t border-border/40 text-center">
                    <div className="text-sm text-muted-foreground">
                      You cannot send a message to yourself.
                    </div>
                  </div>
                ) : (
                <div className="p-3 border-t border-border/40">
                  {/* Hidden file input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={onFileSelected}
                    accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.txt,.csv,.json,image/*"
                  />

                  {/* Upload progress */}
                  {uploadProgress && (
                    <div className="mb-2 p-3 rounded-xl bg-muted/40 border border-border">
                      <div className="flex items-center gap-2 mb-2">
                        <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{uploadProgress.name}</div>
                          <div className="text-xs text-muted-foreground">Uploading… {uploadProgress.progress}%</div>
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-200"
                          style={{ width: `${uploadProgress.progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Pending file preview (before sending) */}
                  {pendingFile && (
                    <div className="mb-2 p-3 rounded-xl bg-muted/40 border border-border">
                      <div className="flex items-start gap-3">
                        {pendingFile.metadata.isImage ? (
                          <img
                            src={pendingFile.metadata.url}
                            alt={pendingFile.metadata.originalName}
                            className="h-16 w-16 rounded-lg object-cover shrink-0"
                          />
                        ) : (
                          <div className="h-16 w-16 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                            <FileText className="h-7 w-7" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{pendingFile.metadata.originalName}</div>
                          <div className="text-xs text-muted-foreground">{pendingFile.metadata.sizeLabel}</div>
                          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">{pendingFile.metadata.extension}</div>
                        </div>
                        <button
                          onClick={cancelPendingFile}
                          className="h-7 w-7 shrink-0 grid place-items-center rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title="Cancel"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <Button onClick={sendFileMessage} size="sm" className="w-full mt-2 bg-primary text-primary-foreground">
                        <Send className="h-3.5 w-3.5 mr-1.5" /> Send {pendingFile.metadata.isImage ? 'image' : 'file'}
                      </Button>
                    </div>
                  )}

                  {recorder.isRecording ? (
                    /* Recording UI */
                    <div className="flex items-center gap-3 p-2 rounded-xl bg-destructive/5 border border-destructive/20">
                      <button
                        onClick={recorder.cancelRecording}
                        className="h-9 w-9 shrink-0 grid place-items-center rounded-full text-destructive hover:bg-destructive/10 transition-colors"
                        title="Cancel"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <div className="flex-1 flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full bg-destructive animate-pulse" />
                        <span className="text-sm font-medium text-destructive">Recording…</span>
                        <span className="text-sm text-muted-foreground tabular-nums">{formatDuration(recorder.duration)}</span>
                      </div>
                      <button
                        onClick={sendVoiceMessage}
                        className="h-9 w-9 shrink-0 grid place-items-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                        title="Send voice message"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  ) : recorder.audioBlob ? (
                    /* Preview recorded audio before sending */
                    <div className="flex items-center gap-3 p-2 rounded-xl bg-muted/40 border border-border">
                      <button
                        onClick={recorder.reset}
                        className="h-9 w-9 shrink-0 grid place-items-center rounded-full text-muted-foreground hover:text-destructive transition-colors"
                        title="Discard"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-muted-foreground mb-1">Voice message preview</div>
                        <AudioMessage audioData={recorder.audioUrl!} isMine={true} isPreview duration={recorder.duration} />
                      </div>
                      <Button onClick={sendVoiceMessage} className="h-9 w-9 shrink-0 p-0 bg-primary text-primary-foreground" title="Send">
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    /* Normal composer */
                    <div className="flex items-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 shrink-0"
                        onClick={onPickFile}
                        title="Attach file (max 50 MB)"
                      >
                        <Paperclip className="h-4 w-4" />
                      </Button>
                      <textarea
                        value={draft}
                        onChange={(e) => onDraftChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault()
                            send()
                          }
                        }}
                        placeholder={`Message ${otherUser?.name || '...'}…`}
                        rows={1}
                        className="flex-1 resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 min-h-[40px] max-h-[120px]"
                      />
                      {draft.trim() ? (
                        <Button onClick={send} className="h-9 w-9 shrink-0 p-0 bg-primary text-primary-foreground">
                          <Send className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button
                          onClick={recorder.startRecording}
                          className="h-9 w-9 shrink-0 p-0 bg-primary text-primary-foreground"
                          title="Record voice message"
                        >
                          <Mic className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  )}
                  <div className="text-[10px] text-muted-foreground mt-1.5 text-center">
                    {recorder.isRecording
                      ? 'Tap send to share · Tap trash to cancel'
                      : uploadProgress
                        ? 'Uploading file…'
                        : pendingFile
                          ? 'Review your attachment and tap send'
                          : 'Press Enter to send · 📎 for files · 🎤 for voice · Shift+Enter for new line'}
                  </div>
                </div>
                )}
              </>
            )}
          </div>
        </div>
      </Card>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* AudioMessage — renders a voice message with play/pause + waveform   */
/* ------------------------------------------------------------------ */

function AudioMessage({
  audioData,
  isMine,
  title,
  isPreview = false,
  duration: knownDuration,
}: {
  audioData: string
  isMine: boolean
  title?: string
  isPreview?: boolean
  duration?: number
}) {
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setIsPlaying] = React.useState(false)
  const [duration, setDuration] = React.useState(knownDuration || 0)
  const [currentTime, setCurrentTime] = React.useState(0)

  // Determine if audioData is a URL (preview) or base64 string
  const src = React.useMemo(() => {
    if (audioData.startsWith('blob:') || audioData.startsWith('http')) return audioData
    return `data:audio/webm;base64,${audioData}`
  }, [audioData])

  React.useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onLoaded = () => {
      if (!knownDuration && audio.duration && !isNaN(audio.duration)) {
        setDuration(Math.floor(audio.duration))
      }
    }
    const onTime = () => setCurrentTime(audio.currentTime)
    const onEnd = () => { setIsPlaying(false); setCurrentTime(0) }
    audio.addEventListener('loadedmetadata', onLoaded)
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('ended', onEnd)
    return () => {
      audio.removeEventListener('loadedmetadata', onLoaded)
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('ended', onEnd)
    }
  }, [knownDuration, src])

  const toggle = () => {
    const audio = audioRef.current
    if (!audio) return
    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
    } else {
      audio.play()
      setIsPlaying(true)
    }
  }

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <div
      className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-2xl min-w-[180px]',
        isMine
          ? 'bg-primary text-primary-foreground rounded-br-md'
          : 'bg-card border border-border/40 rounded-bl-md'
      )}
      title={title}
    >
      <audio ref={audioRef} src={src} preload="metadata" />
      <button
        onClick={toggle}
        className={cn(
          'h-8 w-8 shrink-0 rounded-full grid place-items-center transition-colors',
          isMine ? 'bg-primary-foreground/20 hover:bg-primary-foreground/30' : 'bg-primary/10 hover:bg-primary/20 text-primary'
        )}
      >
        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
      </button>
      <div className="flex-1 min-w-0">
        {/* Waveform visualization */}
        <div className="flex items-center gap-0.5 h-6">
          {Array.from({ length: 24 }).map((_, i) => {
            const filled = (i / 24) * 100 <= progress
            const heights = [40, 60, 80, 100, 70, 50, 90, 65, 75, 45, 85, 55, 95, 35, 70, 60, 80, 50, 90, 65, 75, 45, 85, 55]
            return (
              <div
                key={i}
                className={cn(
                  'w-0.5 rounded-full transition-colors',
                  filled
                    ? (isMine ? 'bg-primary-foreground' : 'bg-primary')
                    : (isMine ? 'bg-primary-foreground/30' : 'bg-muted-foreground/30')
                )}
                style={{ height: `${heights[i]}%` }}
              />
            )
          })}
        </div>
        <div className={cn('flex justify-between text-[10px] mt-0.5', isMine ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
          <span>{isPreview ? 'Preview' : 'Voice message'}</span>
          <span className="tabular-nums">{formatDuration(Math.floor(currentTime))} / {formatDuration(duration)}</span>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* ImageMessage — renders an image attachment with click-to-open       */
/* ------------------------------------------------------------------ */

function ImageMessage({ metadata, isMine, title }: { metadata: FileMetadata; isMine: boolean; title?: string }) {
  const [lightbox, setLightbox] = React.useState(false)
  return (
    <>
      <div
        className="rounded-2xl overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
        title={title}
        onClick={() => setLightbox(true)}
      >
        <img
          src={metadata.url}
          alt={metadata.originalName}
          className="max-w-full max-h-64 object-cover rounded-2xl"
          loading="lazy"
        />
        <div className={cn('flex items-center justify-between px-2 py-1 text-[10px]', isMine ? 'bg-primary text-primary-foreground' : 'bg-card border border-border/40 text-muted-foreground')}>
          <span className="truncate flex-1">{metadata.originalName}</span>
          <span className="shrink-0 ml-2">{metadata.sizeLabel}</span>
        </div>
      </div>
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(false)}
        >
          <button className="absolute top-4 right-4 h-10 w-10 grid place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors">
            <X className="h-5 w-5" />
          </button>
          <img
            src={metadata.url}
            alt={metadata.originalName}
            className="max-w-full max-h-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
          <a
            href={metadata.url}
            download={metadata.originalName}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors text-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <Download className="h-4 w-4" /> Download
          </a>
        </div>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* FileMessage — renders a document attachment with download button    */
/* ------------------------------------------------------------------ */

function FileMessage({ metadata, isMine, title }: { metadata: FileMetadata; isMine: boolean; title?: string }) {
  const iconColor = isMine ? 'text-primary-foreground/80' : 'text-primary'
  const bgColor = isMine ? 'bg-primary-foreground/15' : 'bg-primary/10'
  return (
    <div
      className={cn(
        'flex items-center gap-3 px-3 py-2.5 rounded-2xl min-w-[220px]',
        isMine ? 'bg-primary text-primary-foreground rounded-br-md' : 'bg-card border border-border/40 rounded-bl-md'
      )}
      title={title}
    >
      <div className={cn('h-10 w-10 rounded-lg grid place-items-center shrink-0', bgColor, iconColor)}>
        <FileText className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{metadata.originalName}</div>
        <div className={cn('text-[10px] flex items-center gap-2', isMine ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
          <span className="uppercase tracking-wider">{metadata.extension}</span>
          <span>·</span>
          <span>{metadata.sizeLabel}</span>
        </div>
      </div>
      <a
        href={metadata.url}
        download={metadata.originalName}
        className={cn(
          'h-8 w-8 shrink-0 grid place-items-center rounded-full transition-colors',
          isMine ? 'bg-primary-foreground/15 hover:bg-primary-foreground/25 text-primary-foreground' : 'bg-primary/10 hover:bg-primary/20 text-primary'
        )}
        title="Download"
      >
        <Download className="h-4 w-4" />
      </a>
    </div>
  )
}
