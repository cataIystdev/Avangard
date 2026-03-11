/**
 * Виртуализированный список сообщений
 *
 * Использует react-virtuoso для эффективного рендеринга
 * большого количества сообщений. Начинает скролл снизу,
 * подгружает историю при прокрутке вверх (infinite scroll).
 *
 * @module features/chat/MessageList
 */

import { useMemo, useRef, useCallback, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Virtuoso, type VirtuosoHandle } from "react-virtuoso";
import { Hash } from "lucide-react";
import { useMessages } from "@/hooks/useMessages";
import { useServerMembers } from "@/hooks/useServers";
import { useAuthStore } from "@/store/useAuthStore";
import { useUIStore } from "@/store/useUIStore";
import { MessageItem } from "./MessageItem";
import type { Message } from "@/types";

/** Свойства компонента */
interface MessageListProps {
  /** Идентификатор канала */
  channelId: string;
  /** Название канала (для пустого состояния) */
  channelName: string;
}

/**
 * Большое стартовое значение для firstItemIndex.
 * Virtuoso работает с виртуальными индексами — мы начинаем сдалека,
 * чтобы при prepend старых сообщений индексы не уходили в минус.
 */
const START_INDEX = 100_000;

/**
 * Виртуализированный список сообщений канала.
 *
 * Данные из useInfiniteQuery (DESC порядок) реверсируются
 * для отображения старых сверху, новых снизу.
 */
export function MessageList({ channelId, channelName }: MessageListProps) {
  const { serverId } = useParams<{ serverId: string }>();
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useMessages(channelId);
  const virtuosoRef = useRef<VirtuosoHandle>(null);
  const currentUser = useAuthStore((s) => s.user);
  const { data: members } = useServerMembers(serverId);
  const highlightedMessageId = useUIStore((s) => s.highlightedMessageId);

  /**
   * Флаг: идёт скролл к сообщению из поиска.
   * Пока true — followOutput отключён, чтобы Virtuoso
   * не прокручивал обратно вниз.
   */
  const isScrollingToHighlightRef = useRef(false);

  /** Маппинг userId -> displayName (все участники сервера + бот) */
  const userMap = useMemo(() => {
    const map = new Map<string, string>();
    // AI Bot
    map.set("00000000-0000-4000-8000-000000000000", "AvangardAI");
    if (currentUser) {
      map.set(currentUser.id, currentUser.username);
    }
    if (members) {
      for (const member of members) {
        map.set(member.userId, member.username);
      }
    }
    return map;
  }, [currentUser, members]);

  /** Маппинг userId -> avatarUrl (все участники сервера) */
  const avatarMap = useMemo(() => {
    const map = new Map<string, string | null>();
    if (currentUser) {
      map.set(currentUser.id, currentUser.avatarUrl ?? null);
    }
    if (members) {
      for (const member of members) {
        map.set(member.userId, member.avatarUrl ?? null);
      }
    }
    return map;
  }, [currentUser, members]);

  /** Маппинг userId -> profileThemeSvg (все участники сервера) */
  const profileSvgMap = useMemo(() => {
    const map = new Map<string, string | null>();
    if (currentUser) {
      map.set(currentUser.id, currentUser.profileThemeSvg ?? null);
    }
    if (members) {
      for (const member of members) {
        map.set(member.userId, member.profileThemeSvg ?? null);
      }
    }
    return map;
  }, [currentUser, members]);

  /** Маппинг userId -> roleIds (RBAC роли) */
  const roleIdsMap = useMemo(() => {
    const map = new Map<string, string[]>();
    if (members) {
      for (const member of members) {
        map.set(member.userId, member.roleIds ?? []);
      }
    }
    return map;
  }, [members]);

  /**
   * Все сообщения в хронологическом порядке (старые первыми).
   *
   * API возвращает DESC (новые первыми) на обоих уровнях:
   * - pages: pages[0] = новейшая порция, pages[n] = старейшая
   * - внутри страницы: [msg50, msg49, ..., msg1]
   *
   * Для ASC порядка нужно:
   * 1. Реверсировать порядок страниц (старейшая первой)
   * 2. Реверсировать каждую страницу внутри (старые сообщения первыми)
   */
  const messages: Message[] = useMemo(() => {
    if (!data?.pages) return [];
    return [...data.pages]
      .reverse()
      .flatMap((page) => [...page].reverse());
  }, [data]);

  /**
   * firstItemIndex для Virtuoso.
   *
   * КРИТИЧНО: зависит от currentPagesCount, НЕ от messages.length.
   * При WS-сообщении pages.length не меняется → firstItemIndex стабилен.
   * При fetchNextPage pages.length растёт → firstItemIndex пересчитывается.
   */
  const currentPagesCount = data?.pages.length ?? 0;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const firstItemIndex = useMemo(() => START_INDEX - messages.length, [currentPagesCount]);

  /**
   * Ref для доступа к актуальным messages из scroll-effect без dependency.
   */
  const messagesRef = useRef<Message[]>([]);
  useEffect(() => { messagesRef.current = messages; }, [messages]);

  /**
   * Однократный scroll-to-bottom при загрузке канала.
   *
   * ПОЧЕМУ ref guard:
   * - useEffect([channelId]) стреляет ДО загрузки данных (Virtuoso не смонтирован)
   * - useEffect([messages]) стреляет при КАЖДОМ новом сообщении
   * - ref guard гарантирует: 1 scroll на 1 канал, только когда данные есть
   *
   * ПОЧЕМУ 2 attempt:
   * - 50ms: быстрый scroll после монтирования Virtuoso
   * - 400ms: safety net для async markdown (mermaid SVG, lazy images)
   *
   * ПОЧЕМУ НЕ alignToBottom:
   * - alignToBottom пересчитывает scroll при КАЖДОМ изменении высоты элемента
   * - markdown-контент (mermaid, images, collapse) меняет высоту асинхронно
   * - = постоянные прыжки в больших чатах
   */
  const loadedChannelRef = useRef<string | null>(null);

  useEffect(() => {
    // Сброс при смене канала
    loadedChannelRef.current = null;
  }, [channelId]);

  useEffect(() => {
    if (isLoading || messages.length === 0) return;
    if (loadedChannelRef.current === channelId) return;
    if (highlightedMessageId) return;

    loadedChannelRef.current = channelId;

    const scrollBottom = () => {
      virtuosoRef.current?.scrollToIndex({
        index: messages.length - 1,
        align: "end",
        behavior: "auto",
      });
    };

    // Attempt 1: после монтирования Virtuoso
    const t1 = setTimeout(scrollBottom, 50);
    // Attempt 2: после async markdown рендеринга
    const t2 = setTimeout(scrollBottom, 400);

    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [isLoading, channelId, messages.length, highlightedMessageId]);

  const clearHighlightedMessageId = useUIStore((s) => s.clearHighlightedMessageId);

  /** Стабильный callback для followOutput */
  const handleFollowOutput = useCallback(
    () => (isScrollingToHighlightRef.current ? false : "smooth" as const),
    []
  );

  /**
   * Effect 1: Auto-fetch старых страниц, если сообщение из поиска не загружено.
   * Зависит от messages, чтобы перезапускаться после каждой подгрузки.
   */
  useEffect(() => {
    if (!highlightedMessageId || messages.length === 0) return;

    const msgIndex = messages.findIndex((m) => m.id === highlightedMessageId);

    if (msgIndex === -1) {
      if (hasNextPage && !isFetchingNextPage) {
        isScrollingToHighlightRef.current = true;
        fetchNextPage();
      } else if (!hasNextPage) {
        // Все страницы загружены, сообщение не найдено — отменяем
        clearHighlightedMessageId();
        isScrollingToHighlightRef.current = false;
      }
    }
  }, [highlightedMessageId, messages, hasNextPage, isFetchingNextPage, fetchNextPage, clearHighlightedMessageId]);

  /**
   * Effect 2: Scroll + highlight ПОСЛЕ того как сообщение найдено.
   * Зависит ТОЛЬКО от highlightedMessageId — не отменяется при подгрузке страниц.
   * Использует messagesRef для актуальных данных.
   */
  useEffect(() => {
    if (!highlightedMessageId) return;

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const safeTimeout = (fn: () => void, ms: number) => {
      const id = setTimeout(() => { if (!cancelled) fn(); }, ms);
      timers.push(id);
    };

    const cleanup = () => {
      clearHighlightedMessageId();
      isScrollingToHighlightRef.current = false;
    };

    /**
     * Поллинг: ждём пока сообщение появится в messages (после auto-fetch).
     * Проверяем каждые 200ms, макс 30 раз (6 секунд).
     */
    const waitAndScroll = (attempts = 0) => {
      if (cancelled) return;

      const msgs = messagesRef.current;
      const msgIndex = msgs.findIndex((m) => m.id === highlightedMessageId);

      if (msgIndex === -1) {
        // Ещё не загружено — ждём (auto-fetch effect загружает страницы)
        if (attempts < 30) {
          safeTimeout(() => waitAndScroll(attempts + 1), 200);
        } else {
          cleanup(); // Таймаут — отменяем
        }
        return;
      }

      // Найдено! Скроллим
      isScrollingToHighlightRef.current = true;

      virtuosoRef.current?.scrollToIndex({
        index: msgIndex,
        align: "center",
        behavior: "auto",
      });

      // Ищем DOM-элемент и подсвечиваем
      const highlightElement = (domAttempts = 0) => {
        if (cancelled) return;

        const el = document.querySelector(
          `[data-message-id="${highlightedMessageId}"]`
        ) as HTMLElement | null;

        if (el) {
          el.scrollIntoView({ block: "center", behavior: "smooth" });

          el.animate(
            [
              { backgroundColor: "transparent" },
              { backgroundColor: "rgba(225, 29, 143, 0.15)" },
              { backgroundColor: "transparent" },
              { backgroundColor: "rgba(225, 29, 143, 0.12)" },
              { backgroundColor: "transparent" },
              { backgroundColor: "rgba(225, 29, 143, 0.08)" },
              { backgroundColor: "transparent" },
            ],
            { duration: 2000, easing: "ease-out" }
          );

          safeTimeout(cleanup, 2100);
        } else if (domAttempts < 15) {
          safeTimeout(() => highlightElement(domAttempts + 1), 100);
        } else {
          cleanup();
        }
      };

      safeTimeout(() => highlightElement(), 300);
    };

    safeTimeout(() => waitAndScroll(), 100);

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [highlightedMessageId, clearHighlightedMessageId]);

  /**
   * Подгрузка старых сообщений при достижении верха списка.
   */
  const handleStartReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  /** Состояние загрузки */
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center" style={{ gap: '12px' }}>
          <div
            className="rounded-full border-2 border-primary/30 border-t-primary animate-spin"
            style={{ width: '32px', height: '32px' }}
          />
          <span className="text-sm text-muted-foreground">Загрузка сообщений...</span>
        </div>
      </div>
    );
  }

  /** Пустой канал */
  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center animate-fade-in" style={{ gap: '16px' }}>
          <div
            className="rounded-2xl bg-primary/5 flex items-center justify-center border border-primary/10"
            style={{ width: '64px', height: '64px' }}
          >
            <Hash className="text-primary/30" style={{ width: '32px', height: '32px' }} />
          </div>
          <div className="text-center">
            <h3 className="text-xl font-bold text-foreground">
              Добро пожаловать в #{channelName}
            </h3>
            <p className="text-sm text-muted-foreground" style={{ marginTop: '4px' }}>
              Это начало канала #{channelName}. Напишите первое сообщение!
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1" style={{ position: 'relative' }}>
      {/* Индикатор загрузки старых сообщений */}
      {isFetchingNextPage && (
        <div
          className="flex justify-center"
          style={{ position: 'absolute', top: '8px', left: 0, right: 0, zIndex: 10 }}
        >
          <div
            className="rounded-full bg-[#2b2d31] border border-border flex items-center"
            style={{ padding: '6px 16px', gap: '8px' }}
          >
            <div
              className="rounded-full border-2 border-primary/30 border-t-primary animate-spin"
              style={{ width: '14px', height: '14px' }}
            />
            <span style={{ fontSize: '12px' }} className="text-muted-foreground">
              Загрузка истории...
            </span>
          </div>
        </div>
      )}

      <Virtuoso
        ref={virtuosoRef}
        data={messages}
        firstItemIndex={firstItemIndex}
        initialTopMostItemIndex={messages.length - 1}
        startReached={handleStartReached}
        followOutput={handleFollowOutput}
        defaultItemHeight={72}
        overscan={200}
        itemContent={(index, message) => {
          /** Реальный индекс в массиве messages */
          const realIndex = index - firstItemIndex;
          return (
            <MessageItem
              message={message}
              previousMessage={realIndex > 0 ? messages[realIndex - 1] : undefined}
              userMap={userMap}
              avatarMap={avatarMap}
              profileSvgMap={profileSvgMap}
              roleIdsMap={roleIdsMap}
            />
          );
        }}
        style={{ height: '100%' }}
      />
    </div>
  );
}
