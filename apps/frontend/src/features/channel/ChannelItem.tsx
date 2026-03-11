/**
 * Элемент канала в списке
 *
 * Для голосовых каналов:
 * - Под каналом отображается список участников (аватар, ник, mic/headphone иконки).
 * - Если кто-то стримит — иконка Monitor справа от названия и кнопка на участнике.
 * - Данные участников берутся из backend API (polling каждые 3 секунды).
 * - Для подключённого канала берутся данные из store (мгновенное обновление).
 *
 * @module features/channel/ChannelItem
 */

import { useNavigate, useParams } from "react-router-dom";
import { Hash, Volume2, MicOff, HeadphoneOff, Monitor, Settings } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { useVoiceStore } from "@/store/useVoiceStore";
import { useUIStore } from "@/store/useUIStore";
import { useServerMembers } from "@/hooks/useServers";
import { useHasPermission } from "@/hooks/usePermissions";
import { Permissions } from "@/types/permissions";
import { getVoiceChannelParticipants, type VoiceChannelParticipant } from "@/api/voice.api";
import type { Channel } from "@/types";

/** Свойства компонента ChannelItem */
interface ChannelItemProps {
  channel: Channel;
  /** Включён ли DnD (только для админов) */
  isDndEnabled?: boolean;
}

export function ChannelItem({ channel, isDndEnabled = false }: ChannelItemProps) {
  const { serverId, channelId } = useParams<{
    serverId: string;
    channelId: string;
  }>();
  const navigate = useNavigate();

  const activeVoiceChannelId = useVoiceStore((s) => s.activeChannelId);
  const connect = useVoiceStore((s) => s.connect);
  const voiceParticipantsFromStore = useVoiceStore((s) => s.voiceParticipants);
  const watchStream = useVoiceStore((s) => s.watchStream);

  const { data: members } = useServerMembers(channel.serverId);

  /** RBAC: показ шестерёнки только с MANAGE_CHANNELS */
  const canManageChannels = useHasPermission(serverId, Permissions.MANAGE_CHANNELS);

  /** Polling участников voice канала через backend API (для VOICE каналов) */
  const { data: remoteParticipants } = useQuery({
    queryKey: ["voice-participants", channel.id],
    queryFn: () => getVoiceChannelParticipants(channel.id),
    enabled: channel.type === "VOICE",
    refetchInterval: 1500,
    staleTime: 1000,
  });

  const isActive = channelId === channel.id;
  const isVoiceConnected = activeVoiceChannelId === channel.id;

  const Icon = channel.type === "TEXT" ? Hash : Volume2;

  /**
   * Источник участников:
   * - Если мы подключены → берём из store (мгновенные обновления через LiveKit)
   * - Если не подключены → берём из backend API (polling)
   */
  const participants: VoiceChannelParticipant[] = isVoiceConnected
    ? voiceParticipantsFromStore
    : (remoteParticipants ?? []);

  /** Есть ли стрим в этом канале */
  const hasStream = participants.some((p) => p.isScreenSharing);

  function handleClick() {
    if (channel.type === "VOICE") {
      connect(channel.id, channel.name, channel.serverId);
    }
    navigate(`/channels/${serverId}/${channel.id}`);
  }

  const bgColor = isVoiceConnected
    ? "rgba(225, 29, 143, 0.18)"
    : isActive
      ? "rgba(225, 29, 143, 0.12)"
      : "transparent";

  /** Маппинг userId -> member info */
  const memberMap = new Map<string, { username: string; avatarUrl?: string }>();
  if (members) {
    for (const m of members) {
      memberMap.set(m.userId, { username: m.username, avatarUrl: m.avatarUrl || undefined });
    }
  }

  /** DnD: draggable hook */
  const {
    attributes: dragAttributes,
    listeners: dragListeners,
    setNodeRef: dragRef,
    isDragging,
  } = useDraggable({
    id: `drag-channel-${channel.id}`,
    data: { type: "channel", channel },
    disabled: !isDndEnabled,
  });

  /** DnD: droppable hook (для reorder) */
  const { setNodeRef: dropRef, isOver } = useDroppable({
    id: `drop-channel-${channel.id}`,
    data: { type: "channel", channelId: channel.id },
    disabled: !isDndEnabled,
  });

  /** Комбинированный ref: draggable + droppable */
  function combinedRef(node: HTMLDivElement | null) {
    dragRef(node);
    dropRef(node);
  }

  return (
    <div
      ref={combinedRef}
      {...dragAttributes}
      {...dragListeners}
      style={{
        opacity: isDragging ? 0.4 : 1,
        transition: 'opacity 150ms ease',
        borderTop: isOver && !isDragging ? '2px solid rgba(225, 29, 143, 0.5)' : '2px solid transparent',
        cursor: isDndEnabled ? 'grab' : undefined,
        touchAction: 'none',
      }}
    >
      {/* Кнопка канала (div вместо button — button конфликтует с DnD pointer events) */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={(e) => { if (e.key === 'Enter') handleClick(); }}
        className={cn(
          "w-full flex items-center rounded-md text-[14px]",
          "transition-all duration-150 group cursor-pointer"
        )}
        style={{
          gap: '8px',
          padding: '6px 10px',
          backgroundColor: bgColor,
          color: (isActive || isVoiceConnected) ? 'var(--color-foreground)' : 'var(--color-muted-foreground)',
        }}
        onMouseEnter={(e) => {
          if (!isActive && !isVoiceConnected) {
            e.currentTarget.style.backgroundColor = '#35363c';
            e.currentTarget.style.color = 'rgba(250, 250, 250, 0.9)';
          }
        }}
        onMouseLeave={(e) => {
          if (!isActive && !isVoiceConnected) {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.color = 'var(--color-muted-foreground)';
          }
        }}
      >
        <Icon
          style={{
            width: '18px',
            height: '18px',
            flexShrink: 0,
            opacity: isVoiceConnected ? 1 : 0.65,
            color: isVoiceConnected ? 'var(--color-primary)' : undefined,
          }}
        />
        <span className="truncate flex-1 text-left">{channel.name}</span>

        {/* Шестерёнка настроек канала (видна при hover, только с MANAGE_CHANNELS) */}
        {canManageChannels && (
          <Settings
            className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              useUIStore.getState().openChannelSettings(channel.id);
            }}
          />
        )}


        {/* Иконка стрима (акцентная) */}
        {hasStream && (
          <Monitor
            style={{
              width: '14px',
              height: '14px',
              flexShrink: 0,
              color: 'var(--color-primary)',
            }}
          />
        )}
      </div>

      {/* Список участников (для всех VOICE каналов у которых есть участники) */}
      {channel.type === "VOICE" && participants.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1px',
            marginLeft: '18px',
            paddingLeft: '10px',
            borderLeft: '2px solid rgba(225, 29, 143, 0.15)',
            marginTop: '2px',
            marginBottom: '4px',
          }}
        >
          {participants.map((p) => {
            const member = memberMap.get(p.identity);
            const name = member?.username || p.identity.slice(0, 8);
            const avatar = member?.avatarUrl;

            return (
              <div
                key={p.identity}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '3px 6px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  color: 'var(--color-muted-foreground)',
                }}
              >
                {/* Аватар */}
                {avatar ? (
                  <img
                    src={avatar}
                    alt={name}
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      background: 'rgba(225, 29, 143, 0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '10px',
                      fontWeight: 700,
                      color: 'var(--color-primary)',
                      flexShrink: 0,
                    }}
                  >
                    {name.charAt(0).toUpperCase()}
                  </div>
                )}

                {/* Имя */}
                <span
                  style={{
                    flex: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {name}
                </span>

                {/* Иконки статуса */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
                  {/* Mic off */}
                  {!p.isMicEnabled && (
                    <MicOff
                      style={{
                        width: '12px',
                        height: '12px',
                        color: '#ed4245',
                        opacity: 0.8,
                      }}
                    />
                  )}

                  {/* Deafened */}
                  {p.isDeafened && (
                    <HeadphoneOff
                      style={{
                        width: '12px',
                        height: '12px',
                        color: '#ed4245',
                        opacity: 0.8,
                      }}
                    />
                  )}

                  {/* Screen share кнопка */}
                  {p.isScreenSharing && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isVoiceConnected) {
                          connect(channel.id, channel.name, channel.serverId);
                        }
                        navigate(`/channels/${serverId}/${channel.id}`);
                        /** Задержка чтобы LiveKit успел подключиться */
                        setTimeout(() => watchStream(p.identity), isVoiceConnected ? 0 : 1500);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: '2px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '3px',
                        transition: 'background-color 0.15s',
                      }}
                      title={`Смотреть стрим ${name}`}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'rgba(225, 29, 143, 0.2)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <Monitor
                        style={{
                          width: '12px',
                          height: '12px',
                          color: 'var(--color-primary)',
                        }}
                      />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
