import type { GameState } from './engine';

export type IntroPage = { kicker: string; title: string; body: string };

export const INTRO_PAGES: IntroPage[] = [
  {
    kicker: 'ТРАССА 9 · ПЕНСИЛЬВАНИЯ',
    title: 'Дождь не прекращается.',
    body: '1989 год. В нескольких милях от небольшого городка стоит семейный мотель у старой трассы. Днём сюда заезжают дальнобойщики и случайные путешественники. Ночью дорога почти пустеет. Свет вывески виден издалека, но с самой трассы почти не разобрать, горит ли он для кого-то ещё.'
  },
  {
    kicker: 'НАСЛЕДСТВО',
    title: 'Ключи от чужой жизни.',
    body: 'Несколько недель назад прежний владелец умер, и мотель перешёл к тебе по наследству. Бумаги оформили быстро. Объяснений почти не было. В кабинете остались его вещи, а в книге регистрации — записи, которые никто не стал забирать. Некоторые страницы выглядят так, будто их заполняли уже после его смерти.'
  },
  {
    kicker: 'ПЕРВАЯ СМЕНА',
    title: 'Сегодня ты здесь один.',
    body: 'Это твоя первая вечерняя смена. На стойке лежит книга учёта, рядом — связка ключей и старый телефон. За окнами темнеет. Ты ещё не успел привыкнуть к тишине, когда у въезда останавливается первая машина. Гость уже идёт к двери. Лучше начать с обычных вещей: узнать, кто приехал, и решить, стоит ли давать ему ключ.'
  },
  {
    kicker: 'КАК УСТРОЕНА СМЕНА',
    title: 'Сначала работа. Потом вопросы.',
    body: 'У мотеля есть простые правила, но не все события подчиняются им. Необязательно запоминать всё сразу: нужные действия будут появляться в контекстных подсказках по ходу первой смены.'
  }
];

export type TutorialHint = {
  id: string;
  title: string;
  body: string;
  action: 'ПОНЯТНО' | 'ОТКРЫТЬ ПОЗЖЕ';
};

type TutorialContext = {
  game: GameState;
  modal: string | null;
  screen: string;
  dismissedIds?: string[];
};

export function getTutorialHint({ game, modal, screen, dismissedIds = [] }: TutorialContext): TutorialHint | null {
  let hint: TutorialHint | null = null;
  const hasEvidence = (id: string) => game.evidence.some(item => item.id === id);

  if (game.day === 1 && !game.night && game.guestIndex === 0 && game.guest) {
    if (modal === 'guest' && !game.docs) {
      hint = { id: 'first-docs', title: 'Сначала проверь документы', body: 'Сверь фотографию и данные гостя с тем, что он рассказал. Нажми «Проверить» в карточке документа.', action: 'ПОНЯТНО' };
    } else if (modal === 'guest' && game.docs && !game.inspected) {
      hint = { id: 'first-inspect', title: 'Присмотрись к гостю', body: 'Осмотр помогает заметить детали, которые не совпадают с его словами. Это может пригодиться перед решением.', action: 'ПОНЯТНО' };
    } else if (modal === 'guest' && game.docs && game.inspected) {
      hint = { id: 'first-decision', title: 'Решение за тобой', body: 'Можешь заселить гостя или отказать. Свободный номер, деньги и последствия решения останутся частью этой смены.', action: 'ПОНЯТНО' };
    } else if (screen === 'desk') {
      hint = { id: 'first-arrival', title: 'Первый постоялец', body: 'Гость ждёт у стойки. Нажми прямо на человека, чтобы начать разговор и оформить заселение.', action: 'ПОНЯТНО' };
    }
  } else if (game.day === 1 && !game.night && game.guestIndex === 1 && !game.guest && screen === 'desk') {
    hint = { id: 'first-register', title: 'Пока дорога тихая', body: 'Первый гость уже получил ответ. Открой книгу регистрации, чтобы увидеть запись о решении и текущие расходы. До следующей машины можно заняться мотелем или просто подождать — время приезда указано здесь же.', action: 'ОТКРЫТЬ ПОЗЖЕ' };
  } else if (game.day === 1 && !game.night && screen === 'rooms' && game.guestIndex >= 1) {
    hint = { id: 'first-rooms', title: 'Коридор — часть твоей работы', body: 'Выбирай дверь, чтобы войти в номер. Грязные комнаты нужно подготовить к новым гостям: для уборки нужны $6 и комплект чистого белья.', action: 'ПОНЯТНО' };
  } else if (screen === 'owner-room' && !hasEvidence('owner-ledger-fragment') && !hasEvidence('owner-family-photo')) {
    hint = { id: 'owner-room-first-look', title: 'Вещи прежнего владельца', body: 'Осмотри личный журнал и фотографию. В этой комнате остались следы того, что происходило до твоего приезда.', action: 'ПОНЯТНО' };
  } else if (screen === 'owner-room' && hasEvidence('owner-ledger-fragment') !== hasEvidence('owner-family-photo')) {
    hint = { id: 'owner-room-second-look', title: 'Две находки связаны', body: 'Одна из вещей уже многое объяснила, но вторая может подсказать, почему прежний хозяин так боялся номера 08.', action: 'ПОНЯТНО' };
  } else if (screen === 'owner-room' && hasEvidence('owner-ledger-fragment') && hasEvidence('owner-family-photo') && !hasEvidence('owner-letter-sealed')) {
    hint = { id: 'owner-room-drawer', title: 'Нижний ящик разблокирован', body: 'Теперь можно открыть нижний ящик стола. Похоже, прежний владелец оставил там последнее предупреждение.', action: 'ПОНЯТНО' };
  } else if (game.day === 1 && game.night && screen === 'cameras' && !game.activeEvent && !game.flags.includes('camera-viewed-parking')) {
    hint = { id: 'first-night-parking', title: 'Проверь парковку', body: 'Выбери камеру PARKING и нажми «Осмотреть кадр». Осмотр фиксирует увиденное в журнале наблюдения.', action: 'ПОНЯТНО' };
  } else if (game.day === 1 && game.night && screen === 'cameras' && !game.activeEvent && game.flags.includes('camera-viewed-parking') && !game.flags.includes('camera-viewed-hall')) {
    hint = { id: 'first-night-hall', title: 'Не забывай про коридор', body: 'Переключи монитор на HALLWAY. Иногда важнее не то, что попало в кадр, а то, чего там быть не должно.', action: 'ПОНЯТНО' };
  } else if (game.day === 1 && game.night && screen === 'cameras' && !game.activeEvent && ['parking','hall','laundry','stairs'].every(camera => game.flags.includes('camera-viewed-' + camera))) {
    hint = { id: 'first-night-scan', title: 'Ночь идёт своим чередом', body: 'Кнопка «Сканировать» продвигает время на 20 минут. События могут прервать наблюдение — тогда сначала придётся принять решение.', action: 'ПОНЯТНО' };
  } else if (game.day === 1 && !game.night && !game.guest && game.guestIndex >= 6) {
    hint = { id: 'first-night', title: 'Вечерняя смена завершена', body: 'Когда будешь готов, нажми «Закончить день». Начнётся ночь: камеры, телефон и события мотеля станут особенно важны.', action: 'ПОНЯТНО' };
  }

  return hint && !dismissedIds.includes(hint.id) ? hint : null;
}
