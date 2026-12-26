'use client';

import { Headphones, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { getAuthToken, getAuthUser } from '@/lib/client-auth';
import { API_GATEWAY_URL, WS_URL } from '@/lib/config';
import { useStoreLocation } from '@/lib/location';
import { useStorePreferences } from '@/lib/preferences';
import {
  appendLocalSupportMessage,
  readLocalSupportMessages,
  SharedSupportMsg,
} from '@/lib/support-sync';

interface ChatMessage {
  id: string;
  sender: 'agent' | 'user';
  text: string;
  time: string;
  actionHref?: string;
  actionLabel?: string;
  tag?: string;
}

type TopicCategory = 'All' | 'Orders' | 'Gaming' | 'Promos & PDF' | 'Shipping';

interface QuickTopic {
  label: string;
  category: Exclude<TopicCategory, 'All'>;
  key: string;
}

const QUICK_TOPICS: QuickTopic[] = [
  { label: 'Check my latest order', category: 'Orders', key: 'latest_order' },
  { label: 'Track live shipment', category: 'Orders', key: 'track_help' },
  { label: 'Cancel & refund policy', category: 'Orders', key: 'cancel_policy' },
  { label: 'Promo codes (SHEHAB10 / GAMER20)', category: 'Promos & PDF', key: 'promos' },
  { label: 'Download PDF invoice', category: 'Promos & PDF', key: 'invoice' },
  { label: 'PS5, Xbox, Switch, Wii & PSP', category: 'Gaming', key: 'consoles' },
  { label: 'Reviews & 2-year warranty', category: 'Gaming', key: 'warranty' },
  { label: 'Egypt (ج.م) & US ($) shipping', category: 'Shipping', key: 'shipping' },
  { label: 'Talk to live agent', category: 'Orders', key: 'live_agent' },
];

function nowTime(iso?: string) {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function SupportChatWidget() {
  const location = useStoreLocation();
  const { isAr } = useStorePreferences();
  const [hiddenForStaff, setHiddenForStaff] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<TopicCategory>('All');
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [unread, setUnread] = useState(1);
  const [wsLive, setWsLive] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'agent',
      text: 'Hello! Welcome to SHEHAB STORE Customer Care. Choose any topic below or write your question to reach our live support desk.',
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

      const mergeThread = (serverList: SharedSupportMsg[]) => {
        const localList = readLocalSupportMessages().filter(
          (m) => m.threadId === user.id,
        );
        const combined = [...serverList, ...localList];
        const deduped = new Map<string, SharedSupportMsg>();
        combined.forEach((m) => {
          const id = String(m._id || m.id || `${m.createdAt}-${m.message}`);
          deduped.set(id, m);
        });
        const sorted = Array.from(deduped.values()).sort(
          (a, b) =>
            new Date(a.createdAt || 0).getTime() -
            new Date(b.createdAt || 0).getTime(),
        );
        if (sorted.length > 0) {
          setMessages([
            {
              id: 'welcome',
              sender: 'agent',
              text: `Hi ${user.fullName.split(' ')[0]}! Ask anything or pick a topic — messages sync directly with Customer Care.`,
              time: nowTime(),
            },
            ...sorted.map((m) => ({
              id: String(m._id || m.id || `${m.createdAt}-${Math.random()}`),
              sender: (m.senderId === user.id ? 'user' : 'agent') as 'user' | 'agent',
              text: m.message,
              time: nowTime(m.createdAt),
            })),
          ]);
        }
      };

      fetch(`${API_GATEWAY_URL}/notifications/support/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((body) => {
          const list: SharedSupportMsg[] = body?.data || [];
          mergeThread(list);
        })
        .catch(() => mergeThread([]));

      const socket: Socket = io(WS_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
      });
      socket.on('connect', () => {
        setWsLive(true);
        socket.emit('joinSupportThread', { threadId: user.id });
      });
      socket.on('disconnect', () => setWsLive(false));
      socket.on('support:message', (incoming: SharedSupportMsg) => {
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
              time: nowTime(incoming.createdAt),
            },
          ];
        });
        if (incoming.senderId !== user.id) {
          setUnread((u) => u + 1);
        }
      });

      const onLocalBridge = () => mergeThread([]);
      window.addEventListener('shehab-support-bridge', onLocalBridge);

      return () => {
        window.removeEventListener('shehab-support-bridge', onLocalBridge);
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

  const persistToSupportDesk = async (text: string): Promise<'server' | 'local' | 'guest'> => {
    const token = getAuthToken();
    const user = getAuthUser();
    if (!token || !user) {
      return 'guest';
    }

    try {
      const res = await fetch(`${API_GATEWAY_URL}/notifications/support/messages`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: text }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.data) {
        const saved = body.data as SharedSupportMsg;
        appendLocalSupportMessage(saved);
        return 'server';
      }
    } catch {
      // fall through to local cross-role bridge
    }

    appendLocalSupportMessage({
      threadId: user.id,
      senderId: user.id,
      senderName: user.fullName,
      senderEmail: user.email,
      senderRole: user.role,
      message: text,
    });
    return 'local';
  };

  const pushAgentReply = (
    text: string,
    actionHref?: string,
    actionLabel?: string,
    tag?: string,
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
          tag,
        },
      ]);
    }, 380);
  };

  const handleQuickAction = async (topic: QuickTopic) => {
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: topic.label, time: nowTime() },
    ]);

    // Persist customer inquiry so Support Agents can see what the shopper asked
    await persistToSupportDesk(topic.label);

    if (topic.key === 'latest_order') {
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
          pushAgentReply(
            'You have no active orders yet. Browse our consoles, games, or studio laptops to place your first order!',
            '/catalog',
            'Browse Catalog',
          );
          return;
        }
        pushAgentReply(
          `Your latest order ${latest.orderNumber} is currently ${latest.status} (Shipping to: ${latest.shippingAddress}).`,
          `/track?orderId=${latest._id}`,
          'Open Live Tracker',
          'Sent to Support Desk',
        );
      } catch {
        setTyping(false);
        pushAgentReply(
          'View all order statuses and printable invoices on your Orders page.',
          '/orders',
          'View Orders',
        );
      }
      return;
    }

    if (topic.key === 'track_help') {
      pushAgentReply(
        'Open Track Order to follow live status updates (PENDING → CONFIRMED → PACKING → SHIPPED → DELIVERED) in real time via WebSockets.',
        '/track',
        'Open Live Tracker',
      );
      return;
    }

    if (topic.key === 'cancel_policy') {
      pushAgentReply(
        'Any order that is PENDING, CONFIRMED, or PACKING can be cancelled immediately from Track Order (reserved inventory is returned automatically).',
        '/track',
        'Manage My Orders',
      );
      return;
    }

    if (topic.key === 'promos') {
      pushAgentReply(
        'Active Promo Codes at Checkout: • SHEHAB10 (10% off any order) • VIP15 (15% off $50+) • GAMER20 (20% off $100+).',
        '/checkout',
        'Go to Checkout',
      );
      return;
    }

    if (topic.key === 'invoice') {
      pushAgentReply(
        'You can generate and print/save an official PDF Invoice for any purchase using the "PDF Invoice" button in Orders or Track Order.',
        '/orders',
        'Open Orders & Invoices',
      );
      return;
    }

    if (topic.key === 'consoles') {
      pushAgentReply(
        'We stock PlayStation 5 Slim 1TB, Xbox Series X, Nintendo Switch OLED, Nintendo Wii Family Bundle, PSP Collector Handheld, plus physical game editions & RGB controllers!',
        '/catalog?category=Consoles',
        'Browse Consoles',
      );
      return;
    }

    if (topic.key === 'warranty') {
      pushAgentReply(
        'All hardware includes a 2-year official warranty and 30-day returns. Signed-in shoppers can also leave star ratings & reviews on any product page.',
        '/catalog/SH-PS5-07',
        'View PS5 & Reviews',
      );
      return;
    }

    if (topic.key === 'shipping') {
      pushAgentReply(
        `Currently browsing in ${location.flag} ${location.name} (${location.currency}). Prices convert automatically between EGP (ج.م) and USD ($) using GPS, with 24h express delivery in Cairo, Giza, Alex, and the US.`,
      );
      return;
    }

    pushAgentReply(
      'Your request is now highlighted in the live Customer Service Inbox! Type any details below and a specialist will reply to your thread.',
      undefined,
      undefined,
      'Live Support Active',
    );
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;

    setInput('');
    const userMsgId = `u-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, sender: 'user', text, time: nowTime() },
    ]);

    const deliveryMode = await persistToSupportDesk(text);
    const lower = text.toLowerCase();

    if (
      lower.includes('promo') ||
      lower.includes('discount') ||
      lower.includes('coupon') ||
      lower.includes('كود') ||
      lower.includes('خصم') ||
      lower.includes('كوبون')
    ) {
      pushAgentReply(
        'Try SHEHAB10 (10% off), VIP15 (15% off $50+), or GAMER20 (20% off $100+) directly on Checkout!',
        '/checkout',
        'Apply Promo Code',
        deliveryMode !== 'guest' ? 'Synced to Support Desk' : undefined,
      );
      return;
    }

    if (
      lower.includes('ps5') ||
      lower.includes('xbox') ||
      lower.includes('switch') ||
      lower.includes('wii') ||
      lower.includes('psp') ||
      lower.includes('game') ||
      lower.includes('بلاي') ||
      lower.includes('اكس') ||
      lower.includes('العاب')
    ) {
      pushAgentReply(
        'All gaming consoles (PS5, Xbox Series X, Switch OLED, Wii, PSP) and physical game bundles are in stock with 2-year warranty!',
        '/catalog?category=Consoles',
        'Shop Gaming',
        deliveryMode !== 'guest' ? 'Synced to Support Desk' : undefined,
      );
      return;
    }

    if (
      lower.includes('invoice') ||
      lower.includes('pdf') ||
      lower.includes('فاتور')
    ) {
      pushAgentReply(
        'Open Orders or Track Order and click "PDF Invoice" to print or save a PDF receipt in your selected currency.',
        '/orders',
        'View Invoices',
        deliveryMode !== 'guest' ? 'Synced to Support Desk' : undefined,
      );
      return;
    }

    if (
      lower.includes('order') ||
      lower.includes('track') ||
      lower.includes('طلب') ||
      lower.includes('شحن') ||
      lower.includes('اوردر')
    ) {
      pushAgentReply(
        'You can check live courier updates anytime from Track Order, and a support agent has also received your inquiry.',
        '/track',
        'Track Shipment',
        deliveryMode !== 'guest' ? 'Synced to Support Desk' : undefined,
      );
      return;
    }

    if (
      lower.includes('price') ||
      lower.includes('egp') ||
      lower.includes('جنيه') ||
      lower.includes('سعر') ||
      lower.includes('دولار')
    ) {
      pushAgentReply(
        'Prices automatically switch between EGP (ج.م) in Egypt and USD ($) in the United States via GPS or the country selector in the top bar.',
        undefined,
        undefined,
        deliveryMode !== 'guest' ? 'Synced to Support Desk' : undefined,
      );
      return;
    }

    if (
      lower.includes('cancel') ||
      lower.includes('refund') ||
      lower.includes('الغاء') ||
      lower.includes('استرجاع')
    ) {
      pushAgentReply(
        'Unshipped orders can be cancelled immediately from Track Order for an instant inventory refund, or handled by our Customer Service team.',
        '/track',
        'Manage Order',
        deliveryMode !== 'guest' ? 'Synced to Support Desk' : undefined,
      );
      return;
    }

    if (deliveryMode === 'guest') {
      pushAgentReply(
        'Sign in with a Customer account so your message goes straight to a live Customer Service agent, or pick any quick question above!',
        '/login',
        'Sign In',
      );
      return;
    }

    pushAgentReply(
      'Message delivered to our Customer Service Desk! A support specialist can view and reply directly to your conversation.',
      undefined,
      undefined,
      deliveryMode === 'server' ? 'Live Socket Sent' : 'Sent to Support Queue',
    );
  };

  if (hiddenForStaff) {
    return null;
  }

  const visibleTopics =
    activeCategory === 'All'
      ? QUICK_TOPICS
      : QUICK_TOPICS.filter((t) => t.category === activeCategory);

  return (
    <div className="fixed bottom-4 end-4 z-50 flex flex-col items-end sm:bottom-5 sm:end-5">
      {open && (
        <div className="mb-3 flex h-[495px] w-[min(92vw,390px)] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-[#181C24] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-slate-600 text-white">
                <Headphones className="h-4 w-4" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#181C24] bg-brand-300" />
              </span>
              <div className="leading-tight">
                <div className="text-xs font-black tracking-wide">
                  {isAr ? 'خدمة العملاء المباشرة' : 'Customer Service'}
                </div>
                <div className="flex items-center gap-1 text-[10px] text-brand-200">
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>
                    {wsLive
                      ? isAr ? 'متصل الآن' : 'Live Socket Connected'
                      : isAr ? 'الدعم جاهز' : 'Helpdesk Ready'}{' '}
                    • {location.flag} {isAr ? (location.code === 'EG' ? 'مصر' : 'أمريكا') : location.name}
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

          {/* Topic Category Tabs */}
          <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-3 py-1.5">
            {(['All', 'Orders', 'Gaming', 'Promos & PDF', 'Shipping'] as TopicCategory[]).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                    activeCategory === cat
                      ? 'bg-[#1E2430] text-white'
                      : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
                  }`}
                >
                  {cat}
                </button>
              ),
            )}
          </div>

          {/* Varied Quick Questions */}
          <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto border-b border-slate-200 bg-brand-50/35 px-3 py-2">
            {visibleTopics.map((topic) => (
              <button
                key={topic.key}
                type="button"
                onClick={() => handleQuickAction(topic)}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-700 transition hover:border-brand-500 hover:text-brand-800"
              >
                {topic.label}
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
                      ? 'rounded-br-sm bg-[#1E2430] text-white'
                      : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  {msg.tag && (
                    <div className="mb-1 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[9px] font-bold text-brand-700">
                      ✓ {msg.tag}
                    </div>
                  )}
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
                <div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-400">
                  Support specialist is typing...
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isAr ? 'اسأل بالعربي أو الإنجليزي...' : 'Ask in English or Arabic...'}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-brand-600 focus:bg-white focus:outline-none"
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
        className="group relative flex items-center gap-2 rounded-full bg-[#181C24] px-3 py-2.5 text-xs font-bold text-white shadow-xl ring-2 ring-brand-500/35 transition hover:scale-105 hover:bg-[#232936] sm:gap-2.5 sm:px-4 sm:py-3"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-slate-600 text-white">
          <MessageCircle className="h-3.5 w-3.5" />
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 animate-ping rounded-full bg-brand-300" />
        </span>
        <span>{isAr ? 'خدمة العملاء' : 'Customer Service'}</span>
        {unread > 0 && !open && (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white">
            {unread}
          </span>
        )}
      </button>
    </div>
  );
}
