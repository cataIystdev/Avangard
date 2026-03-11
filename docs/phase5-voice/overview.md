# Phase 5 — Voice & Video

## Обзор

Пятая фаза фронтенда реализует голосовые комнаты на базе LiveKit WebRTC.
Пользователи могут подключаться к голосовым каналам, видеть участников,
управлять микрофоном и звуком, при этом навигация между каналами
не разрывает голосовое соединение.

## Архитектура

```
AppLayout
  |-- VoiceRoomLayer (глобальный, невидимый)
  |     |-- LiveKitRoom (ws://localhost:7880)
  |     |-- VoiceRoomController (синхронизация LiveKit <-> Zustand)
  |
  |-- ChannelSidebar
  |     |-- каналы (ChannelItem)
  |     |-- ActiveVoicePanel (панель управления)
  |     |-- UserPanel
  |
  |-- MainContent
        |-- VoiceRoomView (для VOICE каналов)
              |-- ParticipantGrid
                    |-- ParticipantTile (x N)
```

## Потоки данных

### Подключение к голосовому каналу

1. Пользователь кликает на VOICE канал в `ChannelItem`
2. `useVoiceStore.connect(channelId, name, serverId)` вызывается
3. `voice.api.ts` делает `POST /api/v1/voice/channels/:id/join`
4. API Gateway проксирует на voice-service с X-User-Id
5. voice-service проверяет доступ и генерирует LiveKit JWT
6. JWT сохраняется в `useVoiceStore.token`
7. `VoiceRoomLayer` подхватывает токен и рендерит `<LiveKitRoom>`
8. `VoiceRoomController` синхронизирует connectionState

### Управление аудио

- Мут микрофона: `toggleMic()` -> `VoiceRoomController` -> `room.localParticipant.setMicrophoneEnabled()`
- Деафен: `toggleDeafen()` -> `VoiceRoomController` -> `publication.setSubscribed(false)` для всех remote participants
- Отключение: `disconnect()` -> `token = null` -> `LiveKitRoom` размонтируется

## Связи между файлами

| Файл                      | Зависит от                                       | Используется в                                                       |
| ------------------------- | ------------------------------------------------ | -------------------------------------------------------------------- |
| `voice.api.ts`            | `axios.ts`                                       | `useVoiceStore.ts`                                                   |
| `useVoiceStore.ts`        | `voice.api.ts`                                   | `ChannelItem`, `VoiceRoomView`, `ActiveVoicePanel`, `VoiceRoomLayer` |
| `VoiceRoomLayer.tsx`      | `useVoiceStore`, `VoiceRoomController`           | `AppLayout.tsx`                                                      |
| `VoiceRoomController.tsx` | `useVoiceStore`, `livekit-client`                | `VoiceRoomLayer.tsx`                                                 |
| `ParticipantTile.tsx`     | `@livekit/components-react`                      | `ParticipantGrid.tsx`                                                |
| `ParticipantGrid.tsx`     | `ParticipantTile`, `@livekit/components-react`   | `VoiceRoomView.tsx`                                                  |
| `VoiceRoomView.tsx`       | `useVoiceStore`, `ParticipantGrid`, `useServers` | `MainContent.tsx`                                                    |
| `ActiveVoicePanel.tsx`    | `useVoiceStore`                                  | `ChannelSidebar.tsx`                                                 |
