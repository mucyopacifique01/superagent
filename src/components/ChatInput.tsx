import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { FileText, Image as ImageIcon, Paperclip, Send, Square, X } from 'lucide-react';

interface ChatInputProps {
  onSend: (message: string, files: File[]) => void;
  onStop?: () => void;
  disabled: boolean;
}

interface SelectedFile {
  file: File;
  previewUrl: string | null;
}

const MAX_FILES = 5;
const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = /\.(txt|md|markdown|csv|json|js|jsx|ts|tsx|py|sql|css|html|xml|yaml|yml|log)$/i;

function isAcceptedFile(file: File) {
  return file.type.startsWith('image/') || file.type === 'application/pdf' || ACCEPTED_EXTENSIONS.test(file.name);
}

export function ChatInput({ onSend, onStop, disabled }: ChatInputProps) {
  const [text, setText] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      selectedFiles.forEach(({ previewUrl }) => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
      });
    };
  }, [selectedFiles]);

  const addFiles = (incoming: File[]) => {
    setFileError(null);
    const available = MAX_FILES - selectedFiles.length;
    const next = incoming.slice(0, available);
    if (incoming.length > available) {
      setFileError(`You can attach up to ${MAX_FILES} files at once.`);
    }

    const invalid = next.find((file) => !isAcceptedFile(file));
    if (invalid) {
      setFileError(`${invalid.name} is not a supported image or document.`);
      return;
    }

    const tooLarge = next.find((file) => file.size > MAX_FILE_SIZE);
    if (tooLarge) {
      setFileError(`${tooLarge.name} is larger than 8 MB.`);
      return;
    }

    setSelectedFiles((current) => [
      ...current,
      ...next.map((file) => ({
        file,
        previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
      })),
    ]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles((current) => {
      const removed = current[index];
      if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
      return current.filter((_, fileIndex) => fileIndex !== index);
    });
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if ((!trimmed && selectedFiles.length === 0) || disabled) return;
    onSend(trimmed || 'Please analyze the attached files.', selectedFiles.map(({ file }) => file));
    selectedFiles.forEach(({ previewUrl }) => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    });
    setSelectedFiles([]);
    setText('');
    setFileError(null);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const handleInput = () => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 200)}px`;
  };

  return (
    <div className="px-4 md:px-6 pb-4 pt-2">
      <div className="max-w-3xl mx-auto">
        {selectedFiles.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {selectedFiles.map(({ file, previewUrl }, index) => (
              <div key={`${file.name}-${index}`} className="relative flex items-center gap-2 rounded-xl border border-white/10 bg-[#202020] px-2 py-2 max-w-[220px]">
                {previewUrl ? (
                  <img src={previewUrl} alt="" className="w-10 h-10 rounded-lg object-cover" />
                ) : file.type === 'application/pdf' || file.type.startsWith('text/') || ACCEPTED_EXTENSIONS.test(file.name) ? (
                  <span className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-300 flex items-center justify-center shrink-0">
                    <FileText size={18} />
                  </span>
                ) : (
                  <span className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-300 flex items-center justify-center shrink-0">
                    <ImageIcon size={18} />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate text-xs text-neutral-200">{file.name}</span>
                  <span className="block text-[10px] text-neutral-500">{formatBytes(file.size)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  disabled={disabled}
                  className="absolute -right-2 -top-2 w-5 h-5 rounded-full bg-neutral-700 text-neutral-300 hover:bg-red-500/80 hover:text-white flex items-center justify-center disabled:opacity-40"
                  aria-label={`Remove ${file.name}`}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {fileError && <p className="text-xs text-amber-400 mb-2">{fileError}</p>}

        <div className="relative flex items-end gap-2 bg-[#2a2a2a] rounded-2xl border border-white/10 focus-within:border-white/20 transition-colors px-3 py-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,application/pdf,.txt,.md,.markdown,.csv,.json,.js,.jsx,.ts,.tsx,.py,.sql,.css,.html,.xml,.yaml,.yml,.log"
            className="hidden"
            onChange={(event) => {
              addFiles(Array.from(event.target.files ?? []));
              event.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || selectedFiles.length >= MAX_FILES}
            className="shrink-0 w-8 h-8 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
            aria-label="Attach files"
            title="Attach images or files"
          >
            <Paperclip size={16} />
          </button>
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            onInput={handleInput}
            placeholder="Ask a question or attach files..."
            rows={1}
            disabled={disabled}
            className="flex-1 bg-transparent text-neutral-100 text-sm placeholder:text-neutral-500 outline-none resize-none disabled:opacity-50 max-h-[200px]"
          />
          {disabled && onStop ? (
            <button
              type="button"
              onClick={onStop}
              className="shrink-0 h-8 px-2.5 rounded-lg bg-white/10 hover:bg-red-500/20 text-neutral-200 hover:text-red-300 flex items-center gap-1.5 text-xs font-semibold transition-colors"
              aria-label="Stop the current response"
            >
              <Square size={12} />
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSend}
              disabled={(!text.trim() && selectedFiles.length === 0) || disabled}
              className="shrink-0 w-8 h-8 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-neutral-700 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors"
              aria-label="Send message"
            >
              <Send size={15} />
            </button>
          )}
        </div>
        <p className="text-[11px] text-neutral-600 text-center mt-2">
          Attach images or files up to 8 MB · Enter to send · Shift+Enter for a new line
        </p>
      </div>
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
