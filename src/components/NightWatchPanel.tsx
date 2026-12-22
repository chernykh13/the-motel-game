import type { GameState, NightPatrolLocation } from '../game/engine';

type Props = {
  game: GameState;
  screen: string;
  onNavigate: (screen: string) => void;
};

const patrolStops: Array<{ id: NightPatrolLocation; screen: string; label: string; detail: string; doneDetail: string }> = [
  { id: 'reception', screen: 'desk', label: 'Ресепшен', detail: 'Телефон и вход', doneDetail: 'Записка у телефона замечена' },
  { id: 'corridor', screen: 'rooms', label: 'Коридор', detail: 'Двери и номера', doneDetail: 'Путь и двери проверены' },
  { id: 'parking', screen: 'parking', label: 'Парковка', detail: 'Въезд и фонари', doneDetail: 'Площадка сверена с камерами' },
  { id: 'laundry', screen: 'laundry', label: 'Прачечная', detail: 'Шланги и бельё', doneDetail: 'Чистое бельё убрано от протечки' },
  { id: 'owner-room', screen: 'owner-room', label: 'Комната владельца', detail: 'Старые помещения', doneDetail: 'Старая проводка изучена' }
];

const cameraIds = ['parking', 'hall', 'laundry', 'stairs'];

export default function NightWatchPanel({ game, screen, onNavigate }: Props) {
  if (!game.night) return null;

  const patrolCount = patrolStops.filter(stop => game.flags.includes('night-patrol-' + game.day + '-' + stop.id)).length;
  const cameraCount = cameraIds.filter(id => game.flags.includes('camera-viewed-' + game.day + '-' + id)).length;
  const activeStop = patrolStops.find(stop => stop.screen === screen);
  const allChecked = patrolCount === patrolStops.length && cameraCount === cameraIds.length;
  const objective = allChecked
    ? 'Обход завершён. Оставайся внимателен: ночью ещё может что-то произойти.'
    : cameraCount < cameraIds.length
      ? 'Проверь все четыре камеры. Необычное движение можно заметить только на записи.'
      : 'Камеры проверены. Теперь обойди мотель и осмотри помещения лично.';

  return <section className="night-watch" aria-label="Ночное дежурство">
    <div className="night-watch-top">
      <div>
        <small>НОЧНОЕ ДЕЖУРСТВО · ДЕНЬ {game.day}</small>
        <b>{activeStop ? 'Сейчас: ' + activeStop.label : screen === 'cameras' ? 'Пост наблюдения' : 'Ты не на посту'}</b>
      </div>
      <span className={allChecked ? 'watch-status complete' : 'watch-status'}>{allChecked ? 'ОБХОД ВЫПОЛНЕН' : 'СМЕНА ИДЁТ'}</span>
    </div>
    <p className="night-watch-objective">{objective}</p>
    <div className="night-watch-progress">
      <div><span>КАМЕРЫ</span><b>{cameraCount}/{cameraIds.length}</b><i><em style={{ width: (cameraCount / cameraIds.length * 100) + '%' }}/></i></div>
      <div><span>ОБХОД</span><b>{patrolCount}/{patrolStops.length}</b><i><em style={{ width: (patrolCount / patrolStops.length * 100) + '%' }}/></i></div>
    </div>
    <div className="night-watch-stops">
      <button className={screen === 'cameras' ? 'current' : ''} onClick={() => onNavigate('cameras')}><b>Камеры</b><small>{cameraCount}/4 проверено</small></button>
      {patrolStops.map(stop => {
        const done = game.flags.includes('night-patrol-' + game.day + '-' + stop.id);
        return <button key={stop.id} className={(screen === stop.screen ? 'current ' : '') + (done ? 'done' : '')} onClick={() => onNavigate(stop.screen)}>
          <b>{stop.label}</b><small>{done ? stop.doneDetail : stop.detail}</small>
        </button>;
      })}
    </div>
    <div className="night-watch-note">Не все сигналы означают опасность. Но если что-то заметил — проверь, пока не стало поздно.</div>
  </section>;
}
