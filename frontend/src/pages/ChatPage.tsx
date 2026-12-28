import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Code2, Send } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ChatMessage } from '../types';

interface ConversationItem {
  peer: { _id: string; name: string; online: boolean };
  lastMessage: ChatMessage;
  unreadCount: number;
}

export const ChatPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(searchParams.get('peerId'));
  const [text, setText] = useState('');
  const [isCodeMode, setIsCodeMode] = useState(false);
  const [typingPeer, setTypingPeer] = useState(false);

  const { user, socket, onlineUserIds } = useAuth();
  const queryClient = useQueryClient();

  const { data: convData } = useQuery<{ items: ConversationItem[] }>({
    queryKey: ['conversations', user?._id],
    queryFn: () => apiRequest('/chat/conversations'),
  });

  const activePeerId = selectedPeerId || convData?.items[0]?.peer._id || null;

  const { data: messagesData } = useQuery<{ items: ChatMessage[] }>({
    queryKey: ['messages', activePeerId],
    enabled: Boolean(activePeerId),
    queryFn: () => apiRequest(`/chat/messages/${activePeerId}`),
  });

  useEffect(() => {
    if (!socket || !activePeerId) return;
    socket.emit('chat:join', { peerId: activePeerId });

    const onMsg = () => {
      queryClient.invalidateQueries({ queryKey: ['messages', activePeerId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    };
    const onTyping = (payload: { senderId: string; isTyping: boolean }) => {
      if (payload.senderId === activePeerId) {
        setTypingPeer(payload.isTyping);
      }
    };

    socket.on('chat:message', onMsg);
    socket.on('chat:typing', onTyping);
    return () => {
      socket.off('chat:message', onMsg);
      socket.off('chat:typing', onTyping);
    };
  }, [socket, activePeerId, queryClient]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeerId || !text.trim()) return;

    if (socket?.connected) {
      socket.emit('chat:send', {
        receiverId: activePeerId,
        content: text.trim(),
        kind: isCodeMode ? 'CODE' : 'TEXT',
        language: isCodeMode ? 'ts' : undefined,
      });
      socket.emit('chat:typing', { receiverId: activePeerId, isTyping: false });
    } else {
      await apiRequest(`/chat/messages/${activePeerId}`, {
        method: 'POST',
        body: JSON.stringify({ content: text.trim(), kind: isCodeMode ? 'CODE' : 'TEXT' }),
      });
    }
    setText('');
    setIsCodeMode(false);
    queryClient.invalidateQueries({ queryKey: ['messages', activePeerId] });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="grid h-[75vh] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid-cols-12">
        {/* Conversations Sidebar */}
        <div className="border-r border-slate-200 bg-slate-50 p-4 md:col-span-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Active Peer Chats
          </h2>
          <div className="mt-3 space-y-2">
            {convData?.items.map((c) => {
              const online = c.peer.online || onlineUserIds.includes(c.peer._id);
              return (
                <button
                  key={c.peer._id}
                  onClick={() => setSelectedPeerId(c.peer._id)}
                  className={`flex w-full items-center justify-between rounded-xl p-3 text-left transition ${
                    activePeerId === c.peer._id ? 'bg-slate-900 text-white' : 'bg-white hover:bg-slate-100'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          online ? 'bg-emerald-400' : 'bg-slate-300'
                        }`}
                      />
                      <span className="truncate text-sm font-bold">{c.peer.name}</span>
                    </div>
                    <p
                      className={`mt-0.5 truncate text-xs ${
                        activePeerId === c.peer._id ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      {c.lastMessage.content}
                    </p>
                  </div>
                </button>
              );
            })}
            {convData?.items.length === 0 && !activePeerId && (
              <p className="py-6 text-center text-xs text-slate-400">
                Click "Chat" on any peer in Discover Peers to start a conversation!
              </p>
            )}
          </div>
        </div>

        {/* Message Pane */}
        <div className="flex flex-col md:col-span-8">
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {messagesData?.items.map((m) => {
              const senderId = typeof m.senderId === 'string' ? m.senderId : m.senderId._id;
              const mine = senderId === user?._id;
              return (
                <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                      mine ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-900'
                    }`}
                  >
                    {m.kind === 'CODE' ? (
                      <pre className="overflow-x-auto rounded bg-slate-900 p-2 font-mono text-xs text-emerald-300">
                        <code>{m.content}</code>
                      </pre>
                    ) : (
                      <p>{m.content}</p>
                    )}
                    <span
                      className={`mt-1 block text-[10px] ${
                        mine ? 'text-blue-200' : 'text-slate-400'
                      }`}
                    >
                      {new Date(m.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              );
            })}
            {typingPeer && <p className="text-xs italic text-slate-400">Peer is typing...</p>}
          </div>

          <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-slate-200 p-3">
            <button
              type="button"
              onClick={() => setIsCodeMode(!isCodeMode)}
              className={`rounded-lg border p-2.5 ${
                isCodeMode
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-500'
              }`}
              title="Toggle Code Snippet Mode"
            >
              <Code2 className="h-4 w-4" />
            </button>
            <input
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (socket && activePeerId) {
                  socket.emit('chat:typing', {
                    receiverId: activePeerId,
                    isTyping: e.target.value.length > 0,
                  });
                }
              }}
              placeholder={isCodeMode ? 'Paste code snippet...' : 'Type a message...'}
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={!activePeerId}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-600 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
