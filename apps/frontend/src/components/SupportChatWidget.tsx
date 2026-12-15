'use client';

import { Headphones, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { getAuthToken, getAuthUser } from '@/lib/client-auth';
import { API_GATEWAY_URL, WS_URL } from '@/lib/config';
import { useStoreLocation } from '@/lib/location';

interface ServerSupportMsg {
  id?: string;
  _id?: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  message: string;
  createdAt?: string;
}

interface ChatMessage {
  id: string;
  sender: 'agent' | 'user';
  text: string;
  time: string;
  actionHref?: string;
  actionLabel?: string;
}

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function SupportChatWidget() {
  const location = useStoreLocation();
  const [hiddenForStaff, setHiddenForStaff] = useState(false);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [unread, setUnread] = useState(1);
  const [wsLive, setWsLive] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'agent',
      text: 'Hello! Welcome to SHEHAB STORE Customer Care. How can we help you today?',
      time: nowTime(),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  useEffect(() => {
    const syncSupport = () => {
      const token = getAuthToken();
      const user = getAuthUser();
      const isStaff =
        user?.role === 'customer_service' ||
        user?.role === 'delivery' ||
        user?.role === 'admin';
      setHiddenForStaff(isStaff);
      if (!token || !user || isStaff) {
        setWsLive(false);
        return;
      }

      fetch(`${API_GATEWAY_URL}/notifications/support/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((body) => {
          const list: ServerSupportMsg[] = body?.data || [];
          if (list.length > 0) {
            setMessages(
              list.map((m) => ({
                id: String(m._id || m.id || `${m.createdAt}-${Math.random()}`),
                sender: m.senderId === user.id ? 'user' : 'agent',
                text: m.message,
                time: m.createdAt
                  ? new Date(m.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : nowTime(),
              })),
            );
          }
        })
        .catch(() => {});

      const socket: Socket = io(WS_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
      });
      socket.on('connect', () => {
        setWsLive(true);
        socket.emit('joinSupportThread', { threadId: user.id });
      });
      socket.on('disconnect', () => setWsLive(false));
      socket.on('support:message', (incoming: ServerSupportMsg) => {
        if (incoming.threadId !== user.id) return;
        const msgId = String(incoming.id || incoming._id || `${Date.now()}`);
        setMessages((prev) => {
          if (prev.some((p) => p.id === msgId)) return prev;
          return [
            ...prev,
            {
              id: msgId,
              sender: incoming.senderId === user.id ? 'user' : 'agent',
              text: incoming.message,
              time: nowTime(),
            },
          ];
        });
        if (incoming.senderId !== user.id) {
          setUnread((u) => u + 1);
        }
      });

      return () => {
        socket.disconnect();
      };
    };

    let cleanup = syncSupport();
    const onAuthChange = () => {
      if (cleanup) cleanup();
      cleanup = syncSupport();
    };
    window.addEventListener('novacart-auth-changed', onAuthChange);
    return () => {
      window.removeEventListener('novacart-auth-changed', onAuthChange);
      if (cleanup) cleanup();
    };
  }, []);

  const pushAgentReply = (
    text: string,
    actionHref?: string,
    actionLabel?: string,
  ) => {
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random()}`,
          sender: 'agent',
          text,
          time: nowTime(),
          actionHref,
          actionLabel,
        },
      ]);
    }, 450);
  };

  const handleQuickAction = async (topic: string) => {
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: topic, time: nowTime() },
    ]);

    if (topic === 'Check my latest order') {
      const token = getAuthToken();
      if (!token) {
        pushAgentReply(
          'Please sign in first so I can look up your latest order status.',
          '/login',
          'Sign In Now',
        );
        return;
      }

      setTyping(true);
      try {
        const res = await fetch(`${API_GATEWAY_URL}/orders`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = await res.json();
        const latest = body?.data?.[0];
        setTyping(false);
        if (!latest) {
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              sender: 'agent',
              text: 'You have no active orders yet. Browse our catalog to place your first order!',
              time: nowTime(),
              actionHref: '/catalog',
              actionLabel: 'Browse Catalog',
            },
          ]);
          return;
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: 'agent',
            text: `Your latest order ${latest.orderNumber} is currently ${latest.status} (Shipping to: ${latest.shippingAddress}).`,
            time: nowTime(),
            actionHref: `/track?orderId=${latest._id}`,
            actionLabel: 'Open Live Tracker',
          },
        ]);
      } catch {
        setTyping(false);
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: 'agent',
            text: 'You can view all order details directly on your Orders page.',
            time: nowTime(),
            actionHref: '/orders',
            actionLabel: 'View Orders',
          },
        ]);
      }
      return;
    }

    if (topic === 'Egypt & US shipping') {
      pushAgentReply(
        `You are currently browsing in ${location.flag} ${location.name} (${location.currency}). We offer complimentary next-day express shipping across Cairo, Giza, Alexandria, and all US states.`,
      );
      return;
    }

    if (topic === 'Warranty & returns') {
      pushAgentReply(
        'Every device from SHEHAB STORE includes a 2-year official warranty and 30-day hassle-free returns.',
      );
      return;
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;

    const token = getAuthToken();
    const user = getAuthUser();
    setInput('');

    if (token && user) {
      try {
        const res = await fetch(`${API_GATEWAY_URL}/notifications/support/messages`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ message: text }),
        });
        const body = await res.json();
        if (res.ok && body?.data) {
          const saved: ServerSupportMsg = body.data;
          const id = String(saved._id || saved.id || `u-${Date.now()}`);
          setMessages((prev) =>
            prev.some((p) => p.id === id)
              ? prev
              : [...prev, { id, sender: 'user', text: saved.message, time: nowTime() }],
          );
          return;
        }
      } catch {
        // fallback below if API temporarily unreachable
      }
    }

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text, time: nowTime() },
    ]);

    const lower = text.toLowerCase();

    if (lower.includes('order') || lower.includes('track') || lower.includes('طلب') || lower.includes('شحن')) {
      pushAgentReply(
        'You can check live courier updates anytime from your Track Order page, or click "Check my latest order" above!',
        '/track',
        'Track Shipment',
      );
      return;
    }

    if (lower.includes('price') || lower.includes('egp') || lower.includes('جنيه') || lower.includes('سعر')) {
      pushAgentReply(
        'Prices automatically switch between EGP (ج.م) in Egypt and USD ($) in the United States based on your GPS or selected country in the top bar.',
      );
      return;
    }

    if (lower.includes('cancel') || lower.includes('refund') || lower.includes('الغاء')) {
      pushAgentReply(
        'Orders that have not shipped yet can be cancelled directly from Track Order for an instant refund. Our Customer Service team is also reviewing requests.',
        user?.role === 'customer_service' || user?.role === 'admin' ? '/support' : '/track',
        user?.role === 'customer_service' || user?.role === 'admin'
          ? 'Open Support Desk'
          : 'Manage Order',
      );
      return;
    }

    pushAgentReply(
      'Thank you for reaching out! A SHEHAB STORE customer service specialist has received your note. You can also reach us anytime at support@shehabstore.com.',
    );
  };

  if (hiddenForStaff) {
    return null;
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open && (
        <div className="mb-3 flex h-[430px] w-[330px] flex-col overflow-hidden rounded-3xl border border-violet-200/80 bg-white shadow-2xl sm:w-[365px]">
          <div className="flex items-center justify-between bg-[#110B29] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 text-white">
                <Headphones className="h-4 w-4" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#110B29] bg-cyan-400" />
              </span>
              <div className="leading-tight">
                <div className="text-xs font-black tracking-wide">
                  Customer Service
                </div>
                <div className="flex items-center gap-1 text-[10px] text-cyan-300">
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>
                    {wsLive ? 'Live Chat Active' : 'Online'} • {location.flag} {location.name}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Close customer service chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 border-b border-violet-100 bg-violet-50/50 px-3 py-2">
            {[
              'Check my latest order',
              'Egypt & US shipping',
              'Warranty & returns',
            ].map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => handleQuickAction(topic)}
                className="rounded-full border border-violet-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-700 transition hover:border-violet-500 hover:text-violet-700"
              >
                {topic}
              </button>
            ))}
          </div>

          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto bg-slate-50/40 p-3.5 text-xs"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed shadow-sm ${
                    msg.sender === 'user'
                      ? 'rounded-br-sm bg-[#120D2D] text-white'
                      : 'rounded-bl-sm border border-violet-100 bg-white text-slate-800'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.actionHref && msg.actionLabel && (
                    <Link
                      href={msg.actionHref}
                      onClick={() => setOpen(false)}
                      className="store-btn-accent mt-2 inline-block rounded-xl px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      {msg.actionLabel} →
                    </Link>
                  )}
                </div>
                <span className="mt-1 px-1 text-[10px] text-slate-400">
                  {msg.time}
                </span>
              </div>
            ))}

            {typing && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm border border-violet-100 bg-white px-3.5 py-2 text-xs font-semibold text-slate-400">
                  Support specialist is typing...
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-violet-100 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask customer service..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="store-btn-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white transition"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setUnread(0);
        }}
        className="group relative flex items-center gap-2.5 rounded-full bg-[#110B29] px-4 py-3 text-xs font-bold text-white shadow-2xl ring-2 ring-violet-500/50 transition hover:scale-105 hover:bg-violet-700"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-white">
          <MessageCircle className="h-3.5 w-3.5" />
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 animate-ping rounded-full bg-cyan-300" />
        </span>
        <span>Customer Service</span>
        {unread > 0 && !open && (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white">
            {unread}
          </span>
        )}
      </button>
    </div>
  );
}
