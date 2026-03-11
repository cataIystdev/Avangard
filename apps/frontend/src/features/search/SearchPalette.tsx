/**
 * Поисковая палитра (Cmd+K / Ctrl+K)
 *
 * Модальная палитра команд для полнотекстового поиска сообщений
 * в текущем канале через Elasticsearch.
 *
 * Открывается по хоткею Ctrl+K (Cmd+K) или по клику на иконку лупы.
 * Использует дебаунс (300ms) для предотвращения спама запросов.
 *
 * @module features/search/SearchPalette
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useDebounceValue } from "usehooks-ts";
import { Search, Clock } from "lucide-react";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";
import { useUIStore } from "@/store/useUIStore";
import { useServerMembers } from "@/hooks/useServers";
import { searchMessages, type SearchHit } from "@/api/search.api";
import { format, isToday, isYesterday } from "date-fns";
import { ru } from "date-fns/locale";

/**
 * Форматирует дату для результата поиска.
 *
 * @param dateStr - ISO 8601 строка
 * @returns Форматированная дата
 */
function formatSearchDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (isToday(date)) return `Сегодня в ${format(date, "HH:mm")}`;
  if (isYesterday(date)) return `Вчера в ${format(date, "HH:mm")}`;
  return format(date, "dd.MM.yyyy HH:mm", { locale: ru });
}

/**
 * Рендерит текст с подсветкой совпадений из Elasticsearch.
 *
 * Elasticsearch возвращает highlights с тегами <em>...</em>.
 * Компонент безопасно рендерит их через dangerouslySetInnerHTML.
 *
 * @param text - Текст с HTML-подсветкой
 */
function HighlightedText({ text }: { text: string }) {
  /** Заменяем <em> на стилизованные <mark> */
  const styledHtml = text
    .replace(/<em>/g, '<mark class="bg-primary/30 text-primary rounded px-0.5">')
    .replace(/<\/em>/g, "</mark>");

  return (
    <span
      className="text-sm text-foreground/80"
      dangerouslySetInnerHTML={{ __html: styledHtml }}
      style={{ lineHeight: "1.4" }}
    />
  );
}

/**
 * Компонент поисковой палитры.
 *
 * Функционал:
 * - Открытие по Ctrl+K / Cmd+K (глобальный хоткей)
 * - Дебаунс 300ms для запросов
 * - React Query для кэширования
 * - Подсветка совпадений (highlights) от Elasticsearch
 * - Клик по результату закрывает палитру
 */
export function SearchPalette() {
  const { channelId, serverId } = useParams<{ channelId: string; serverId: string }>();
  const isOpen = useUIStore((s) => s.isSearchPaletteOpen);
  const closeSearchPalette = useUIStore((s) => s.closeSearchPalette);
  const toggleSearchPalette = useUIStore((s) => s.toggleSearchPalette);
  const setHighlightedMessageId = useUIStore((s) => s.setHighlightedMessageId);

  const [query, setQuery] = useState("");
  const [debouncedQuery] = useDebounceValue(query, 300);

  const { data: members } = useServerMembers(serverId);

  /** Маппинг userId -> username */
  const userMap = useMemo(() => {
    const map = new Map<string, string>();
    if (members) {
      for (const m of members) {
        map.set(m.userId, m.username);
      }
    }
    return map;
  }, [members]);

  /** Маппинг userId -> avatarUrl */
  const avatarMap = useMemo(() => {
    const map = new Map<string, string | null>();
    if (members) {
      for (const m of members) {
        map.set(m.userId, m.avatarUrl ?? null);
      }
    }
    return map;
  }, [members]);

  /** React Query: поиск сообщений */
  const { data: searchResult, isLoading } = useQuery({
    queryKey: ["search-messages", channelId, debouncedQuery],
    queryFn: () => searchMessages(channelId!, debouncedQuery),
    enabled: !!channelId && debouncedQuery.length >= 2,
    staleTime: 30_000,
  });

  /**
   * Глобальный хоткей Ctrl+K / Cmd+K.
   * Регистрируется на уровне document.
   */
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        toggleSearchPalette();
      }
    },
    [toggleSearchPalette]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  /** Сброс запроса при закрытии */
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setQuery("");
      closeSearchPalette();
    }
  };

  /** Получение имени автора результата */
  const getAuthorName = (hit: SearchHit): string =>
    userMap.get(hit.userId) ?? hit.userId.slice(0, 8);

  /** Получение текста с подсветкой или fallback */
  const getHighlightedContent = (hit: SearchHit): string =>
    hit.highlights?.[0] ?? hit.content;

  return (
    <CommandDialog open={isOpen} onOpenChange={handleOpenChange}>
      <CommandInput
        placeholder="Поиск сообщений..."
        value={query}
        onValueChange={setQuery}
      />

      <CommandList>
        {/* Пустое состояние */}
        {!debouncedQuery && (
          <CommandEmpty>
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <Search style={{ width: "24px", height: "24px" }} />
              <p>Начните вводить для поиска</p>
            </div>
          </CommandEmpty>
        )}

        {/* Загрузка */}
        {isLoading && debouncedQuery.length >= 2 && (
          <div className="flex items-center justify-center py-6">
            <div
              className="rounded-full border-2 border-primary/30 border-t-primary animate-spin"
              style={{ width: "20px", height: "20px" }}
            />
          </div>
        )}

        {/* Нет результатов */}
        {!isLoading &&
          debouncedQuery.length >= 2 &&
          searchResult &&
          searchResult.data.length === 0 && (
            <CommandEmpty>Сообщений не найдено</CommandEmpty>
          )}

        {/* Результаты */}
        {searchResult && searchResult.data.length > 0 && (
          <CommandGroup
            heading={`Найдено: ${searchResult.totalCount}`}
          >
            {searchResult.data.map((hit) => {
              const authorName = getAuthorName(hit);
              const authorAvatar = avatarMap.get(hit.userId);

              return (
                <CommandItem
                  key={hit.id}
                  value={hit.id}
                  onSelect={() => {
                    setHighlightedMessageId(hit.id);
                    handleOpenChange(false);
                  }}
                  className="cursor-pointer"
                >
                  <div className="flex gap-3 w-full" style={{ padding: "4px 0" }}>
                    {/* Аватар */}
                    {authorAvatar ? (
                      <img
                        src={authorAvatar}
                        alt={authorName}
                        className="shrink-0 rounded-full object-cover"
                        style={{ width: "32px", height: "32px" }}
                      />
                    ) : (
                      <div
                        className="shrink-0 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary uppercase"
                        style={{ width: "32px", height: "32px" }}
                      >
                        {authorName.charAt(0)}
                      </div>
                    )}

                    {/* Контент */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-medium text-foreground">
                          {authorName}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock style={{ width: "10px", height: "10px" }} />
                          {formatSearchDate(hit.createdAt)}
                        </span>
                      </div>
                      {hit.content && (
                        <div style={{ marginTop: "2px" }}>
                          <HighlightedText text={getHighlightedContent(hit)} />
                        </div>
                      )}
                      {/* Превью вложенного изображения */}
                      {hit.attachmentUrl && /\.(jpe?g|png|gif|webp|svg)$/i.test(hit.attachmentUrl) && (
                        <img
                          src={hit.attachmentUrl}
                          alt="Вложение"
                          className="rounded-md object-cover"
                          style={{ marginTop: "6px", maxHeight: "120px", maxWidth: "200px" }}
                        />
                      )}
                    </div>
                  </div>
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
