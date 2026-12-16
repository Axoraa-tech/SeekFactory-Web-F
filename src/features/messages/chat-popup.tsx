"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Loader2, Maximize2, Send, X } from "lucide-react";
import { getApi } from "@/shared/api";
import type { MessageItem } from "@/shared/api/contracts";
import type { BuyerProfile } from "@/entities/user";
import { useRegionalSettings } from "@/shared/i18n/regional-context";
import { mediaThumb } from "@/shared/api/http-api";
import { cn } from "@/shared/lib/cn";

type ChatTarget = { slug: string; manufacturerId?: string };
type ChatPopupApi = {
  /** Opens the factory's chat in a floating window. false: the caller should navigate instead. */
  openChat: (target: ChatTarget) => boolean;
};

const ChatPopupContext = createContext<ChatPopupApi | null>(null);

/** Optional: components outside the buyer shell (no provider) keep their plain link. */
export function useChatPopup() {
  return useContext(ChatPopupContext);
}

/**
 * A floating chat window for "Chat with this factory" buttons on seek videos and photos, so a buyer
 * can message the factory without leaving the feed. Guests and manufacturer accounts keep the link
 * to /messages, which handles sign-in and the supplier rules.
 */
export function ChatPopupProvider({ user, children }: { user: BuyerProfile | null; children: ReactNode }) {
  const [target, setTarget] = useState<ChatTarget | null>(null);
  const canPopup = Boolean(user) && user?.role !== "Supplier";

  const openChat = useCallback((next: ChatTarget) => {
    if (!canPopup || !next.slug) return false;
    setTarget(next);
    return true;
  }, [canPopup]);

  return (
    <ChatPopupContext.Provider value={{ openChat }}>
      {children}
      {target && <ChatPopupWindow key={target.slug} slug={target.slug} manufacturerId={target.manufacturerId} onClose={() => setTarget(null)} />}
    </ChatPopupContext.Provider>
  );
}

type Thread = { id: string; name: string; logoUrl?: string };

function ChatPopupWindow({ slug, manufacturerId, onClose }: { slug: string; manufacturerId?: string; onClose: () => void }) {
  const { t } = useRegionalSettings();
  const [thread, setThread] = useState<Thread | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Find the existing conversation with this factory, or start one
  useEffect(() => {
    let live = true;
    (async () => {
      const api = getApi();
      const recent = await api.messages.listRecent(50).catch(() => []);
      let conversation = recent.find((c) => c.manufacturer.slug === slug);
      if (!conversation) {
        const id = manufacturerId ?? (await api.manufacturers.getBySlug(slug))?.manufacturer.id;
        if (!id) throw new Error(t("seller.couldNotOpenChat", "Could not open the chat."));
        conversation = await api.messages.startConversation(id);
      }
      if (!live) return;
      setThread({ id: conversation.id, name: conversation.manufacturer.name, logoUrl: conversation.manufacturer.logoUrl });
      const history = await api.messages.getMessages(conversation.id);
      if (live) setMessages(history);
      void api.messages.markAsRead(conversation.id).catch(() => {});
    })().catch((err) => {
      if (live) setError(err instanceof Error ? err.message : t("seller.couldNotOpenChat", "Could not open the chat."));
    });
    return () => { live = false; };
  }, [slug, manufacturerId, t]);

  // Live replies from the factory
  useEffect(() => {
    if (!thread) return;
    return getApi().messages.onMessageStream(thread.id, (incoming) => {
      setMessages((prev) => {
        const at = prev.findIndex((m) => m.id === incoming.id);
        if (at >= 0) return prev.map((m, i) => (i === at ? incoming : m));
        return [...prev, incoming];
      });
    });
  }, [thread]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (thread) inputRef.current?.focus();
  }, [thread]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const send = async () => {
    const body = text.trim();
    if (!thread || !body || sending) return;
    setSending(true);
    setError(null);
    try {
      const saved = await getApi().messages.sendMessage(thread.id, body);
      setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("chat.messageNotSentPleaseRetry", "Message not sent. Please retry."));
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label={thread?.name ?? t("common.chat", "Chat")}
      className="fixed inset-x-2 bottom-[72px] z-[60] flex h-[min(520px,75vh)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl sm:inset-x-auto sm:right-5 sm:w-[360px] lg:bottom-5"
    >
      <header className="flex items-center gap-2.5 border-b border-line bg-white px-3 py-2.5">
        {thread?.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaThumb(thread.logoUrl, 160)} alt="" className="h-8 w-8 shrink-0 rounded-full border border-line object-cover" />
        ) : (
          <div className="h-8 w-8 shrink-0 rounded-full bg-slate-100" />
        )}
        <p className="min-w-0 flex-1 truncate text-sm font-bold text-ink">{thread?.name ?? t("common.chat", "Chat")}</p>
        <Link
          href={thread ? `/messages?conversation=${thread.id}` : `/messages?with=${slug}`}
          onClick={onClose}
          title={t("chatPopup.openInMessages", "Open in Messages")}
          aria-label={t("chatPopup.openInMessages", "Open in Messages")}
          className="grid h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink"
        >
          <Maximize2 className="h-4 w-4" />
        </Link>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("common.close", "Close")}
          className="grid h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div ref={listRef} className="flex-1 space-y-2 overflow-y-auto bg-canvas/60 p-3">
        {!thread && !error && (
          <div className="flex h-full items-center justify-center text-ink-muted">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        )}
        {thread && messages.length === 0 && (
          <p className="pt-8 text-center text-xs text-ink-muted">
            {t("chat.startTheConversation", "Start the conversation")}
          </p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={cn("flex", m.sender === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm",
                m.sender === "user" ? "rounded-br-md bg-brand-blue text-white" : "rounded-bl-md border border-line bg-white text-ink",
                m.deleted && "italic opacity-70",
              )}
            >
              {m.deleted
                ? t("chat.thisMessageWasDeleted", "This message was deleted")
                : m.text || (m.attachment ? m.attachment.name ?? "📎" : "")}
              <span className={cn("mt-0.5 block text-right text-[10px]", m.sender === "user" ? "text-white/70" : "text-ink-muted")}>
                {m.time}
              </span>
            </div>
          </div>
        ))}
      </div>

      {error && <p role="alert" className="border-t border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">{error}</p>}

      <form
        className="flex items-end gap-2 border-t border-line bg-white p-2"
        onSubmit={(e) => { e.preventDefault(); void send(); }}
      >
        <textarea
          ref={inputRef}
          rows={1}
          value={text}
          disabled={!thread}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); }
          }}
          placeholder={t("chatPopup.typeMessage", "Type a message…")}
          className="max-h-28 min-h-[38px] flex-1 resize-none rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-brand-blue"
        />
        <button
          type="submit"
          disabled={!thread || !text.trim() || sending}
          aria-label={t("common.send", "Send")}
          className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-xl bg-brand-blue text-white disabled:opacity-50"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
}

/**
 * Link to a factory's chat: a plain left click opens the floating chat window; guests, manufacturer
 * accounts, middle/ctrl-clicks and pages without the buyer shell still go to /messages.
 */
export function FactoryChatLink({
  slug,
  manufacturerId,
  className,
  children,
  ...rest
}: { slug?: string; manufacturerId?: string; className?: string; children: ReactNode; title?: string; "aria-label"?: string }) {
  const popup = useChatPopup();
  return (
    <Link
      {...rest}
      href={slug ? `/messages?with=${slug}` : "/messages"}
      className={className}
      onClick={(e) => {
        e.stopPropagation();
        if (!slug || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (popup?.openChat({ slug, manufacturerId })) e.preventDefault();
      }}
    >
      {children}
    </Link>
  );
}
