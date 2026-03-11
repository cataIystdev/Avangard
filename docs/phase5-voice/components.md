# Компоненты Phase 5 — Voice

## VoiceRoomLayer

**Путь:** `src/features/voice/VoiceRoomLayer.tsx`
**Тип:** Глобальный, невидимый

Обертка LiveKitRoom, рендерится в AppLayout. Обеспечивает сохранение
WebRTC-соединения при навигации между каналами. При наличии token
и activeChannelId в useVoiceStore -- рендерит LiveKitRoom с аудио.

**Зависимости:** `@livekit/components-react`, `useVoiceStore`, `VoiceRoomController`

---

## VoiceRoomController

**Путь:** `src/features/voice/VoiceRoomController.tsx`
**Тип:** Внутренний, невидимый

Синхронизирует состояние LiveKit SDK с Zustand-стором:

- connectionState (Connected/Connecting/Disconnected)
- Микрофон (isMicMuted -> setMicrophoneEnabled)
- Деафен (isDeafened -> setSubscribed на remote publications)

**Зависимости:** `livekit-client`, `@livekit/components-react`, `useVoiceStore`

---

## ParticipantTile

**Путь:** `src/features/voice/ParticipantTile.tsx`
**Тип:** Визуальный

Карточка одного участника голосовой комнаты:

- Аватар 80px (изображение или первая буква, gradient bg)
- Ring-свечение при речи (useIsSpeaking, акцентный primary цвет)
- Badge MicOff при выключенном микрофоне
- Имя из userMap или participant.name

**Зависимости:** `@livekit/components-react`, `lucide-react`

---

## ParticipantGrid

**Путь:** `src/features/voice/ParticipantGrid.tsx`
**Тип:** Визуальный

CSS Grid сетка участников:

- 1 участник: 1 колонка
- 2-4: 2 колонки
- 5+: 3 колонки

**Зависимости:** `@livekit/components-react`, `ParticipantTile`

---

## VoiceRoomView

**Путь:** `src/features/voice/VoiceRoomView.tsx`
**Тип:** Визуальный, основная зона

Два режима:

1. Не подключен: приглашение + кнопка "Подключиться"
2. Подключен: заголовок + ParticipantGrid + панель управления (mic/deafen/disconnect)

**Зависимости:** `useVoiceStore`, `ParticipantGrid`, `useServerMembers`

---

## ActiveVoicePanel

**Путь:** `src/features/voice/ActiveVoicePanel.tsx`
**Тип:** Визуальный, компактный

Панель над UserPanel в ChannelSidebar:

- Статус акцентным цветом (primary)
- Название канала
- Кнопки: mic, deafen, disconnect
- Анимация slideIn/slideOut

**Зависимости:** `useVoiceStore`, `lucide-react`
