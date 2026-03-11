/**
 * Рендерер Markdown для сообщений чата
 *
 * Полная поддержка:
 * - GitHub Flavored Markdown (таблицы, strikethrough, task lists, автоссылки)
 * - Подсветка синтаксиса кода (highlight.js)
 * - Mermaid-диаграммы (```mermaid блоки)
 * - Математика (KaTeX): инлайн $...$ и блочная $$...$$
 * - Изображения через URL (![alt](url)) с модалкой просмотра
 * - Сворачиваемые цитаты (blockquote) — 2 строки + fade
 * - Копирование inline code по клику
 * - Сворачиваемое сообщение целиком (для длинных)
 *
 * @module features/chat/MarkdownRenderer
 */

import { memo, useEffect, useRef, useState, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import mermaid from "mermaid";
import { ChevronDown, Copy, Check } from "lucide-react";
import { ImageViewerModal } from "./ImageViewerModal";

import "katex/dist/katex.min.css";
import "highlight.js/styles/github-dark.min.css";

/** Инициализация Mermaid */
mermaid.initialize({
  startOnLoad: false,
  theme: "dark",
  themeVariables: {
    darkMode: true,
    background: "#1e1f22",
    primaryColor: "#e11d8f",
    primaryTextColor: "#e8e8e8",
    primaryBorderColor: "#444",
    lineColor: "#888",
    secondaryColor: "#2b2d31",
    tertiaryColor: "#313338",
    fontSize: "14px",
  },
  securityLevel: "loose",
  fontFamily: "Inter, sans-serif",
});

/* ───────────────────────────────────
   Вспомогательные компоненты
   ─────────────────────────────────── */

/**
 * Mermaid-диаграмма: ```mermaid → SVG.
 */
function MermaidDiagram({ code }: { code: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      try {
        const id = `mermaid-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const { svg: rendered } = await mermaid.render(id, code.trim());
        if (!cancelled) { setSvg(rendered); setError(""); }
      } catch (err) {
        if (!cancelled) { setError(err instanceof Error ? err.message : "Ошибка"); setSvg(""); }
      }
    };
    render();
    return () => { cancelled = true; };
  }, [code]);

  if (error) {
    return (
      <div className="rounded-md bg-destructive/10 border border-destructive/30 text-destructive text-sm"
        style={{ padding: "8px 12px", margin: "4px 0" }}>
        <strong>Mermaid:</strong> {error}
      </div>
    );
  }
  if (!svg) {
    return (
      <div className="rounded-md bg-white/5 flex items-center justify-center text-muted-foreground text-sm"
        style={{ padding: "16px", margin: "4px 0" }}>
        Загрузка диаграммы...
      </div>
    );
  }
  return (
    <div ref={containerRef} className="rounded-md overflow-auto"
      style={{ margin: "4px 0", padding: "8px", background: "#1e1f22" }}
      dangerouslySetInnerHTML={{ __html: svg }} />
  );
}

/**
 * Сворачиваемая цитата (blockquote).
 *
 * В свёрнутом виде — 2 строки с fade-out градиентом.
 * По клику на кнопку — раскрывается полностью.
 */
function CollapsibleBlockquote({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(true);
  const [needsCollapse, setNeedsCollapse] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current) {
      // Если цитата выше 56px (~2 строки) — делаем сворачиваемой
      setNeedsCollapse(contentRef.current.scrollHeight > 56);
    }
  }, [children]);

  return (
    <div style={{ position: "relative", margin: "4px 0" }}>
      <blockquote
        className="text-foreground/70 italic"
        style={{
          borderLeft: "3px solid rgba(225, 29, 143, 0.5)",
          paddingLeft: "12px",
          margin: 0,
        }}
      >
        <div
          ref={contentRef}
          style={{
            maxHeight: collapsed && needsCollapse ? "56px" : undefined,
            overflow: "hidden",
            transition: "max-height 0.3s ease",
            position: "relative",
          }}
        >
          {children}
          {/* Градиент затухания */}
          {collapsed && needsCollapse && (
            <div
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                height: "28px",
                background: "linear-gradient(transparent, #2b2d31)",
                pointerEvents: "none",
              }}
            />
          )}
        </div>
      </blockquote>
      {needsCollapse && (
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="text-xs text-primary/70 hover:text-primary transition-colors flex items-center gap-1"
          style={{ marginTop: "2px", marginLeft: "15px" }}
        >
          <ChevronDown
            style={{
              width: "12px",
              height: "12px",
              transition: "transform 0.2s",
              transform: collapsed ? "rotate(0deg)" : "rotate(180deg)",
            }}
          />
          {collapsed ? "Развернуть цитату" : "Свернуть"}
        </button>
      )}
    </div>
  );
}

/**
 * Inline code с копированием по клику.
 */
function CopyableInlineCode({ children, ...props }: React.HTMLAttributes<HTMLElement>) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    const text = typeof children === "string" ? children : String(children);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* ignore */ }
  }, [children]);

  return (
    <code
      onClick={handleCopy}
      className="rounded bg-white/10 text-primary cursor-pointer hover:bg-white/15 transition-colors inline-flex items-center gap-1"
      style={{ padding: "1px 6px", fontSize: "0.875em", position: "relative" }}
      title="Нажмите, чтобы скопировать"
      {...props}
    >
      {children}
      {copied ? (
        <Check style={{ width: "11px", height: "11px", color: "#22c55e", flexShrink: 0 }} />
      ) : (
        <Copy style={{ width: "10px", height: "10px", opacity: 0.4, flexShrink: 0 }} />
      )}
    </code>
  );
}

/**
 * Изображение из Markdown с модалкой просмотра.
 */
function MarkdownImage({ src, alt }: { src?: string; alt?: string }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!src) return null;

  return (
    <>
      <img
        src={src}
        alt={alt || "Изображение"}
        className="rounded-md cursor-pointer hover:opacity-90 transition-opacity"
        style={{
          maxWidth: "400px",
          maxHeight: "384px",
          objectFit: "contain",
          margin: "4px 0",
          display: "block",
        }}
        loading="lazy"
        onClick={() => setIsOpen(true)}
      />
      {isOpen && (
        <ImageViewerModal
          src={src}
          alt={alt || "Изображение"}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

/* ───────────────────────────────────
   Основной компонент
   ─────────────────────────────────── */

/** Высота, после которой сообщение сворачивается */
const COLLAPSE_THRESHOLD = 200;

interface MarkdownRendererProps {
  /** Текст сообщения (markdown) */
  content: string;
}

/**
 * Рендерер Markdown с полной поддержкой.
 *
 * Длинные сообщения (>200px) сворачиваются по умолчанию.
 * Мемоизирован для виртуализированных списков.
 */
export const MarkdownRenderer = memo(function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const [collapsed, setCollapsed] = useState(true);
  const [needsCollapse, setNeedsCollapse] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current) {
      setNeedsCollapse(contentRef.current.scrollHeight > COLLAPSE_THRESHOLD);
    }
  }, [content]);

  return (
    <div style={{ position: "relative" }}>
      {/* Контент */}
      <div
        ref={contentRef}
        style={{
          maxHeight: collapsed && needsCollapse ? `${COLLAPSE_THRESHOLD}px` : undefined,
          overflow: "hidden",
          transition: "max-height 0.35s ease",
          position: "relative",
        }}
      >
        <div className="markdown-body">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex, rehypeHighlight]}
            components={{
              /* Code blocks + inline code */
              code({ className, children, ...props }) {
                const match = /language-(\w+)/.exec(className || "");
                const lang = match?.[1];
                const codeStr = String(children).replace(/\n$/, "");

                if (lang === "mermaid") {
                  return <MermaidDiagram code={codeStr} />;
                }

                // Inline code → копируемый
                if (!className) {
                  return <CopyableInlineCode {...props}>{children}</CopyableInlineCode>;
                }

                // Block code
                return <code className={className} {...props}>{children}</code>;
              },

              pre({ children }) {
                return (
                  <pre className="rounded-md overflow-auto text-sm"
                    style={{
                      padding: "12px", margin: "4px 0",
                      background: "#1e1f22",
                      border: "1px solid rgba(255,255,255,0.06)",
                    }}>
                    {children}
                  </pre>
                );
              },

              /* Изображения → модалка */
              img({ src, alt }) {
                return <MarkdownImage src={src} alt={alt} />;
              },

              /* Ссылки → новая вкладка */
              a({ href, children }) {
                return (
                  <a href={href} target="_blank" rel="noopener noreferrer"
                    className="text-primary hover:underline">
                    {children}
                  </a>
                );
              },

              /* Таблицы */
              table({ children }) {
                return (
                  <div className="overflow-auto rounded-md" style={{ margin: "4px 0" }}>
                    <table className="text-sm"
                      style={{ borderCollapse: "collapse", width: "100%", border: "1px solid rgba(255,255,255,0.1)" }}>
                      {children}
                    </table>
                  </div>
                );
              },
              th({ children }) {
                return (
                  <th className="text-left text-foreground font-medium"
                    style={{ padding: "6px 12px", borderBottom: "1px solid rgba(255,255,255,0.15)", background: "rgba(255,255,255,0.05)" }}>
                    {children}
                  </th>
                );
              },
              td({ children }) {
                return (
                  <td className="text-foreground/80"
                    style={{ padding: "6px 12px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                    {children}
                  </td>
                );
              },

              /* Цитаты → сворачиваемые */
              blockquote({ children }) {
                return <CollapsibleBlockquote>{children}</CollapsibleBlockquote>;
              },

              /* Заголовки */
              h1({ children }) {
                return <h1 className="text-xl font-bold text-foreground" style={{ margin: "8px 0 4px" }}>{children}</h1>;
              },
              h2({ children }) {
                return <h2 className="text-lg font-bold text-foreground" style={{ margin: "6px 0 3px" }}>{children}</h2>;
              },
              h3({ children }) {
                return <h3 className="text-base font-semibold text-foreground" style={{ margin: "4px 0 2px" }}>{children}</h3>;
              },

              hr() { return <hr className="border-white/10" style={{ margin: "8px 0" }} />; },

              /* Списки */
              ul({ children }) {
                return <ul style={{ paddingLeft: "20px", margin: "2px 0", listStyleType: "disc" }}>{children}</ul>;
              },
              ol({ children }) {
                return <ol style={{ paddingLeft: "20px", margin: "2px 0", listStyleType: "decimal" }}>{children}</ol>;
              },
              li({ children }) {
                return <li className="text-foreground/90" style={{ marginBottom: "1px" }}>{children}</li>;
              },

              /* Параграфы */
              p({ children }) {
                return <p style={{ margin: "2px 0", lineHeight: "1.4" }}>{children}</p>;
              },

              /* Форматирование */
              strong({ children }) {
                return <strong className="font-semibold text-foreground">{children}</strong>;
              },
              em({ children }) { return <em className="italic">{children}</em>; },
              del({ children }) {
                return <del className="line-through text-foreground/50">{children}</del>;
              },

              /* Чекбоксы */
              input({ checked, ...props }) {
                return (
                  <input type="checkbox" checked={checked} readOnly
                    className="accent-primary"
                    style={{ marginRight: "6px", verticalAlign: "middle" }}
                    {...props} />
                );
              },
            }}
          >
            {content}
          </ReactMarkdown>
        </div>
      </div>

      {/* Градиент затухания для свёрнутого сообщения */}
      {collapsed && needsCollapse && (
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: "48px",
            background: "linear-gradient(transparent, #313338)",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Кнопка развернуть/свернуть */}
      {needsCollapse && (
        <button
          onClick={(e) => {
            setCollapsed((c) => {
              if (c) {
                // Разворачиваем → прокрутим к кнопке после анимации
                setTimeout(() => {
                  (e.target as HTMLElement).scrollIntoView({ block: "nearest", behavior: "smooth" });
                }, 350);
              }
              return !c;
            });
          }}
          className="text-xs text-primary/70 hover:text-primary transition-colors flex items-center gap-1"
          style={{ marginTop: "4px", position: "relative", zIndex: 2 }}
        >
          <ChevronDown
            style={{
              width: "12px",
              height: "12px",
              transition: "transform 0.2s",
              transform: collapsed ? "rotate(0deg)" : "rotate(180deg)",
            }}
          />
          {collapsed ? "Показать полностью" : "Свернуть"}
        </button>
      )}
    </div>
  );
});
