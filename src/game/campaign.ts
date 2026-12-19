import type { GameState } from './engine';

export type CampaignChapterStatus = 'complete' | 'active' | 'locked';

export type CampaignChapter = {
  id: string;
  title: string;
  summary: string;
  objective: string;
  status: CampaignChapterStatus;
};

export type CampaignProgressState = {
  chapters: CampaignChapter[];
  completed: number;
  total: number;
  activeChapter: CampaignChapter | null;
};

export function getCampaignProgress(game: GameState): CampaignProgressState {
  const hasEvidence = (id: string) => game.evidence.some(item => item.id === id);
  const completed = [
    game.day > 1,
    hasEvidence('owner-letter-sealed') && hasEvidence('room-08-door-anomaly'),
    game.flags.includes('room-08-camera-resolved') && game.flags.includes('room-08-night-chain-complete'),
    game.flags.includes('room-08-call-resolved'),
    game.flags.includes('room-08-aftercall-resolved')
  ];
  const definitions = [
    {
      id: 'opening-shift',
      title: 'I. Книга регистрации',
      summary: 'Ты принял ключи от мотеля. В книге прежнего владельца остались записи, которые не дают покоя.',
      objective: 'Провести первую смену и встретить рассвет.'
    },
    {
      id: 'unlisted-room',
      title: 'II. Номер без записи',
      summary: 'Личные вещи владельца и чужая подпись указывают на номер, которого нет в книге.',
      objective: 'Найти запечатанное письмо владельца и проверить дверь номера 08.'
    },
    {
      id: 'blind-camera',
      title: 'III. Слепая камера',
      summary: 'Камера фиксирует дверь, которой не должно быть на плане мотеля.',
      objective: 'Разобраться с записью из закрытого крыла и решить, слушать ли стук.'
    },
    {
      id: 'voice-on-line',
      title: 'IV. Голос по линии',
      summary: 'Телефон звонит из комнаты, которой не должно существовать.',
      objective: 'Решить, отвечать ли на звонок из номера 08.'
    },
    {
      id: 'former-owner',
      title: 'V. Вместо хозяина',
      summary: 'После звонка в мотеле остаётся след человека, который когда-то здесь жил.',
      objective: 'Проверить комнату прежнего владельца или отключённую телефонную линию.'
    }
  ];
  const firstIncomplete = completed.findIndex(value => !value);
  const chapters = definitions.map((chapter, index): CampaignChapter => ({
    ...chapter,
    status: completed[index] ? 'complete' : index === firstIncomplete ? 'active' : 'locked'
  }));
  return {
    chapters,
    completed: completed.filter(Boolean).length,
    total: completed.length,
    activeChapter: chapters.find(chapter => chapter.status === 'active') ?? null
  };
}
