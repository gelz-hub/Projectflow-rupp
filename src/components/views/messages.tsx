'use client'

import * as React from 'react'
import { ArrowLeft, Download, FileText, Mic, Paperclip, Pause, Play, X } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Empty, PageBody, PageHeader, initials } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getSocket } from '@/lib/socket'
import { useFetch } from '@/hooks/use-fetch'
import { useAudioRecorder, blobToBase64, formatDuration } from '@/hooks/use-audio-recorder'
import { cn, parseJson } from '@/lib/utils'
import { format } from 'date-fns'
import { shortWhen } from '@/lib/dates'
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

function fullTime(iso: string): string {
  return format(new Date(iso), 'd MMMM yyyy, HH:mm')
}

export function MessagesView() {
  const { user, activeConversationId, navigate } = useAppStore()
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

  // Nothing records what has been read per person, so "to answer" means the
  // other person wrote last.
  const toAnswer = conversations.filter((c) => c.lastMessage && c.lastSenderId !== user?.id).length

  return (
    <>
      <PageHeader
        title="Messages"
        subtitle={toAnswer === 0 ? 'You have answered everybody' : `${toAnswer} to answer`}
        actions={<Button onClick={() => navigate('students')}>New message</Button>}
      />
      <PageBody>
        <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <div className={cn('flex-col border-6 border-foreground lg:flex', activeConvId ? 'hidden' : 'flex')}>
            <div className="border-b-3 border-foreground p-3">
              <Input aria-label="Find a conversation" placeholder="Find a conversation" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <div className="flex flex-col divide-y-3 divide-foreground overflow-y-auto scrollbar-thin lg:max-h-[560px]">
              {filteredConvs.length === 0 && <p className="p-5 text-[17px]">{conversations.length === 0 ? 'You have no conversations yet. Choose New message to start one.' : 'No conversation with that name.'}</p>}
              {filteredConvs.map((conv) => {
                const other = parseJson<Participant[]>(conv.participants, []).find((p) => p.id !== user?.id)
                const active = conv.id === activeConvId
                return (
                  <button
                    key={conv.id}
                    onClick={() => setActiveConvId(conv.id)}
                    aria-current={active || undefined}
                    className={cn('flex w-full items-center gap-3 p-4 text-left', active ? 'bg-primary text-primary-foreground' : 'hover:bg-accent')}
                  >
                    <Avatar>
                      <AvatarImage src={other?.avatar} alt="" />
                      <AvatarFallback>{initials(other?.name)}</AvatarFallback>
                    </Avatar>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[17px] font-bold">{conv.title || other?.name || 'Unknown'}</span>
                        <span className="shrink-0 text-[15px]">{shortWhen(conv.lastMessageAt)}</span>
                      </span>
                      <span className="truncate text-[15px]">
                        {conv.lastSenderId === user?.id && 'You: '}
                        {conv.lastMessage || 'No messages yet'}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {!activeConvId ? (
            <Empty className="hidden lg:flex" title="Choose a conversation" description="Pick somebody on the left, or start a new message." />
          ) : (
            <section className="flex h-[calc(100dvh-140px)] min-h-[480px] min-w-0 flex-col border-6 border-foreground lg:h-[640px]">
              <div className="flex items-center gap-3 border-b-3 border-foreground p-4">
                <Button variant="outline" size="icon" className="lg:hidden" aria-label="All conversations" onClick={() => setActiveConvId(null)}><ArrowLeft className="size-6" /></Button>
                <div className="min-w-0 flex-1">
                  <h2 className="display-s truncate">{activeConv?.title || otherUser?.name || 'Conversation'}</h2>
                  {isOtherOnline && <p className="text-[15px] font-bold">Online now</p>}
                </div>
                {otherUser && <Button variant="outline" className="hidden sm:inline-flex" onClick={() => navigate('student-profile', { id: otherUser.id })}>Profile</Button>}
              </div>

              <div ref={scrollRef} className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 scrollbar-thin md:p-6">
                {liveMessages.length === 0 && <p className="text-[17px]">No messages yet. Write the first one.</p>}
                {liveMessages.map((msg) => {
                  const isMine = msg.senderId === user?.id
                  const isAudio = msg.body.startsWith('__audio:')
                  const fileMetadata = msg.body.startsWith('__file:') ? parseJson<FileMetadata | null>(msg.body.substring(7), null) : null
                  return (
                    <div
                      key={msg.id}
                      title={fullTime(msg.createdAt)}
                      className={cn(
                        'flex w-fit max-w-[88%] flex-col gap-1 border-3 border-foreground px-4 py-3 md:max-w-[72%]',
                        isMine ? 'self-end bg-primary text-primary-foreground' : 'self-start bg-background text-foreground'
                      )}
                    >
                      <span className="text-[15px] leading-[1.3] font-bold">{isMine ? 'You' : msg.senderName}, {shortWhen(msg.createdAt)}{isMine && msg.read && ', read'}</span>
                      {isAudio ? <AudioMessage audioData={msg.body.substring(8)} />
                        : fileMetadata ? (fileMetadata.isImage ? <ImageMessage metadata={fileMetadata} /> : <FileMessage metadata={fileMetadata} />)
                          : <span className="text-[17px] break-words whitespace-pre-wrap">{msg.body}</span>}
                    </div>
                  )
                })}
                {typingUser && <p className="text-[15px] font-bold" role="status">{typingUser.name} is writing…</p>}
              </div>

              <div className="border-t-3 border-foreground p-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={onFileSelected}
                  accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.txt,.csv,.json,image/*"
                />
                {uploadProgress ? (
                  <div className="flex flex-col gap-2">
                    <p className="truncate text-[17px] font-bold">Uploading {uploadProgress.name}, {uploadProgress.progress}%</p>
                    <div className="h-4 border-3 border-foreground"><div className="h-full bg-accent" style={{ width: `${uploadProgress.progress}%` }} /></div>
                  </div>
                ) : pendingFile ? (
                  <div className="flex flex-wrap items-center gap-3">
                    {pendingFile.metadata.isImage ? (
                      <img src={pendingFile.metadata.url} alt="" className="size-16 border-3 border-foreground object-cover" />
                    ) : <FileText className="size-8 shrink-0" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px] font-bold">{pendingFile.metadata.originalName}</span>
                      <span className="text-[15px]">{pendingFile.metadata.sizeLabel}</span>
                    </span>
                    <Button variant="outline" onClick={cancelPendingFile}>Remove</Button>
                    <Button onClick={sendFileMessage}>Send file</Button>
                  </div>
                ) : recorder.isRecording ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="flex-1 text-[17px] font-bold" role="status">Recording, {formatDuration(recorder.duration)}</p>
                    <Button variant="outline" onClick={recorder.cancelRecording}>Cancel</Button>
                    <Button onClick={recorder.stopRecording}>Stop</Button>
                  </div>
                ) : recorder.audioBlob ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-[200px] flex-1"><AudioMessage audioData={recorder.audioUrl!} duration={recorder.duration} /></div>
                    <Button variant="outline" onClick={recorder.reset}>Delete</Button>
                    <Button onClick={sendVoiceMessage}>Send voice message</Button>
                  </div>
                ) : (
                  <div className="flex items-end gap-2 md:gap-3">
                    <Button variant="outline" size="icon" onClick={onPickFile} aria-label="Attach a file, up to 50 MB"><Paperclip className="size-5" /></Button>
                    <Button variant="outline" size="icon" onClick={recorder.startRecording} aria-label="Record a voice message"><Mic className="size-5" /></Button>
                    <textarea
                      value={draft}
                      onChange={(e) => onDraftChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault()
                          send()
                        }
                      }}
                      aria-label="Write a message"
                      placeholder="Write a message"
                      rows={1}
                      className="max-h-[120px] min-h-12 min-w-0 flex-1 resize-none border-3 border-foreground bg-background px-4 py-2 text-[17px]"
                    />
                    <Button onClick={send} disabled={!draft.trim()}>Send</Button>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </PageBody>
    </>
  )
}

/** Voice message with a play button and a block progress bar. */
function AudioMessage({ audioData, duration: knownDuration }: { audioData: string; duration?: number }) {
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
    <div className="flex min-w-[200px] items-center gap-3">
      <audio ref={audioRef} src={src} preload="metadata" />
      <button onClick={toggle} aria-label={isPlaying ? 'Pause' : 'Play voice message'} className="grid size-11 shrink-0 place-items-center border-3 border-current bg-accent text-accent-foreground">
        {isPlaying ? <Pause className="size-5" /> : <Play className="size-5" />}
      </button>
      <div className="min-w-0 flex-1">
        <div className="h-3 border-3 border-current"><div className="h-full bg-accent" style={{ width: `${progress}%` }} /></div>
        <span className="text-[15px]">{formatDuration(Math.floor(currentTime))} of {formatDuration(duration)}</span>
      </div>
    </div>
  )
}

/** Picture in a message. Opens large on click. */
function ImageMessage({ metadata }: { metadata: FileMetadata }) {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label={`Open ${metadata.originalName}`}>
        <img src={metadata.url} alt={metadata.originalName} loading="lazy" className="max-h-64 max-w-full object-cover" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-primary p-5 text-primary-foreground" onClick={() => setOpen(false)}>
          <img src={metadata.url} alt={metadata.originalName} className="max-h-[80vh] max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
          <div className="flex gap-6">
            <a href={metadata.url} download={metadata.originalName} className="link" onClick={(e) => e.stopPropagation()}>Download</a>
            <button className="link flex items-center gap-1"><X className="size-5" /> Close</button>
          </div>
        </div>
      )}
    </>
  )
}

/** File in a message, with its download link. */
function FileMessage({ metadata }: { metadata: FileMetadata }) {
  return (
    <a href={metadata.url} download={metadata.originalName} className="group flex items-center gap-3">
      <FileText className="size-7 shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[17px] font-bold break-words group-hover:underline">{metadata.originalName}</span>
        <span className="text-[15px]">{metadata.sizeLabel}</span>
      </span>
      <Download className="size-5 shrink-0" />
    </a>
  )
}
