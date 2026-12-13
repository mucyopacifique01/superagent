import { useEffect, useState, type ReactNode } from 'react';
import { Ban, Bot, Check, Edit3, FileText, Loader2, Telescope, User, X, Zap } from 'lucide-react';
import type { Attachment, Message } from '@/types/chat';

interface ChatMessageProps {
  message: Message;
  onEdit?: (messageId: string, content: string) => void;
}

export function ChatMessage({ message, onEdit }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);

  useEffect(() => {
    setDraft(message.content);
  }, [message.id, message.content]);

  const saveEdit = () => {
    const next = draft.trim();
    if (!next || !onEdit) return;
    onEdit(message.id, next);
    setEditing(false);
  };

  return (
    <div className={`flex gap-3 px-4 md:px-6 py-5 ${isUser ? '' : 'bg-white/[0.02]'}`}>
      <div
        className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
          isUser ? 'bg-blue-600 text-white' : 'bg-emerald-600 text-white'
        }`}
      >
        {isUser ? <User size={16} /> : <Bot size={16} />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <p className="text-xs font-semibold text-neutral-400">{isUser ? 'You' : 'Assistant'}</p>
          {!isUser && message.mode && (
            <span
              className={`inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${
                message.mode === 'fast'
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'bg-blue-500/10 text-blue-400'
              }`}
              title={message.category ? `Classified as ${message.category}` : undefined}
            >
              {message.mode === 'fast' ? <Zap size={9} /> : <Telescope size={9} />}
              {message.mode}
              {message.latency_ms ? ` · ${formatLatency(message.latency_ms)}` : ''}
            </span>
          )}
          {!isUser && message.status === 'running' && (
            <span className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400">
              <Loader2 size={9} className="animate-spin" />
              running
            </span>
          )}
          {!isUser && message.status === 'cancelled' && (
            <span className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-neutral-500/10 text-neutral-400">
              <Ban size={9} />
              stopped
            </span>
          )}
          {!isUser && message.status === 'failed' && (
            <span className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-red-500/10 text-red-400">
              failed
            </span>
          )}
          {isUser && onEdit && !editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="ml-auto inline-flex items-center gap-1 text-[10px] text-neutral-500 hover:text-neutral-200 transition-colors"
              aria-label="Edit message"
            >
              <Edit3 size={12} />
              Edit
            </button>
          )}
        </div>

        {message.attachments && message.attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {message.attachments.map((attachment) => (
              <AttachmentPreview key={attachment.id} attachment={attachment} />
            ))}
          </div>
        )}

        {editing ? (
          <div className="space-y-2">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              rows={Math.min(8, Math.max(2, draft.split('\n').length))}
              autoFocus
              className="w-full rounded-xl bg-[#242424] border border-white/15 px-3 py-2.5 text-sm text-neutral-100 outline-none focus:border-blue-400/60 resize-y"
            />
            <div className="flex items-center gap-2">
              <button type="button" onClick={saveEdit} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white">
                <Check size={13} />
                Send edited message
              </button>
              <button type="button" onClick={() => { setDraft(message.content); setEditing(false); }} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-neutral-300">
                <X size={13} />
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="text-sm text-neutral-200 leading-relaxed break-words space-y-2">
            {isUser ? (
              <p className="whitespace-pre-wrap">{message.content}</p>
            ) : message.content ? (
              renderMarkdown(message.content)
            ) : (
              <p className="text-neutral-500 italic">
                {message.status === 'cancelled' ? 'Stopped before an answer was saved.' : 'Waiting for the agent team...'}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function AttachmentPreview({ attachment }: { attachment: Attachment }) {
  if (attachment.kind === 'image' && attachment.url) {
    return (
      <a href={attachment.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border border-white/10 hover:border-white/25 transition-colors">
        <img src={attachment.url} alt={attachment.name} className="max-w-[260px] max-h-56 object-cover" />
      </a>
    );
  }

  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 hover:bg-white/[0.08] transition-colors"
    >
      <FileText size={16} className="text-blue-300 shrink-0" />
      <span className="min-w-0">
        <span className="block max-w-[180px] truncate text-xs text-neutral-200">{attachment.name}</span>
        <span className="block text-[10px] text-neutral-500">{formatBytes(attachment.size)}</span>
      </span>
    </a>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatLatency(ms: number) {
  const seconds = ms / 1000;
  if (seconds < 10) return `${seconds.toFixed(1)}s`;
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return s ? `${m}m ${s}s` : `${m}m`;
}

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(INLINE).filter(Boolean).map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={key} className="px-1.5 py-0.5 rounded bg-white/10 text-[13px] text-emerald-300">
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      return (
        <a
          key={key}
          href={link[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-400 underline underline-offset-2 hover:text-blue-300"
        >
          {link[1]}
        </a>
      );
    }
    return <span key={key}>{part}</span>;
  });
}

function renderMarkdown(content: string): ReactNode {
  const nodes: ReactNode[] = [];
  const fence = /```([a-zA-Z0-9+#-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let block = 0;

  while ((match = fence.exec(content)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(...renderText(content.slice(lastIndex, match.index), `b${block++}`));
    }
    nodes.push(
      <pre
        key={`code-${block++}`}
        className="rounded-lg bg-black/40 border border-white/10 px-3 py-2 overflow-x-auto text-[12.5px] text-neutral-200"
      >
        <code>{match[2].replace(/\n$/, '')}</code>
      </pre>,
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    nodes.push(...renderText(content.slice(lastIndex), `b${block++}`));
  }

  return <>{nodes}</>;
}

function renderText(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const lines = text.split('\n');
  let list: { ordered: boolean; items: string[] } | null = null;
  let counter = 0;

  const flushList = () => {
    if (!list) return;
    const items = list.items.map((item, i) => <li key={`${keyPrefix}-li-${i}`}>{renderInline(item, `${keyPrefix}-li-${i}`)}</li>);
    out.push(
      list.ordered ? (
        <ol key={`${keyPrefix}-ol-${counter++}`} className="list-decimal pl-5 space-y-1">
          {items}
        </ol>
      ) : (
        <ul key={`${keyPrefix}-ul-${counter++}`} className="list-disc pl-5 space-y-1">
          {items}
        </ul>
      ),
    );
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trimEnd();

    const bullet = line.match(/^\s*[-*+]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);

    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      const value = (bullet?.[1] ?? numbered?.[1]) ?? '';
      if (!list || list.ordered !== ordered) {
        flushList();
        list = { ordered, items: [] };
      }
      list.items.push(value);
      continue;
    }

    flushList();

    if (line.trim() === '') {
      out.push(<div key={`${keyPrefix}-sp-${counter++}`} className="h-1" />);
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const size = level <= 2 ? 'text-base' : 'text-sm';
      out.push(
        <p key={`${keyPrefix}-h-${counter++}`} className={`${size} font-semibold text-white pt-1`}>
          {renderInline(heading[2], `${keyPrefix}-h-${counter}`)}
        </p>,
      );
      continue;
    }

    out.push(
      <p key={`${keyPrefix}-p-${counter++}`}>{renderInline(line, `${keyPrefix}-p-${counter}`)}</p>,
    );
  }

  flushList();
  return out;
}
