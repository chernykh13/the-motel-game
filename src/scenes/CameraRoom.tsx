import { useEffect, useState } from 'react';
import { Camera, ShieldAlert } from 'lucide-react';
import { getResidentCorridorRoom, isCameraSignalLost, type GameState } from '../game/engine';

function CameraRoom({ game, time, onAdvance, onNotice, onInspect, onRecord, onRecordMovement, onRecordCorridor }: { game: GameState; time: string; onAdvance: () => void; onNotice: (message: string) => void; onInspect: (cameraId: string) => void; onRecord: () => void; onRecordMovement: () => void; onRecordCorridor: () => void }) {
  const cameras = [
    { id: 'parking', label: 'PARKING', place: 'ВЪЕЗД С ТРАССЫ 9', status: 'OUTDOOR' },
    { id: 'hall', label: 'HALLWAY', place: 'ГОСТЕВОЙ КОРИДОР', status: 'INDOOR' },
    { id: 'laundry', label: 'LAUNDRY', place: 'ПРАЧЕЧНАЯ', status: 'SERVICE' },
    { id: 'stairs', label: 'BACK DOOR', place: 'ЧЁРНЫЙ ВЫХОД', status: 'REAR' }
  ] as const;
  const [active, setActive] = useState<'parking' | 'hall' | 'laundry' | 'stairs'>('parking');
  useEffect(() => { if (game.activeEvent === 'corridor-intruder') setActive('hall'); }, [game.activeEvent]);
  const scanned = cameras.filter(camera => game.flags.includes('camera-viewed-' + game.day + '-' + camera.id)).map(camera => camera.id);
  const selected = cameras.find(c => c.id === active)!;
  const anomaly = game.night && game.flags.includes('parking-figure') && active === 'parking';
  const minute = game.nightMinute;
  const signalLost = isCameraSignalLost(game, active);
  const movementRoom = game.flags.find(flag => flag.startsWith('resident-movement-room-'))?.slice('resident-movement-room-'.length) ?? null;
  const corridorPresenceRoom = getResidentCorridorRoom(game);
  const hallMovement = game.night && active === 'hall' && !!movementRoom && !game.flags.includes('camera-recorded-resident-movement');
  const hallCorridorPresence = game.night && active === 'hall' && !!corridorPresenceRoom && !game.flags.includes('camera-recorded-resident-corridor');
  const hallShadow = (game.night && active === 'hall' && minute >= 26 * 60 + 10 && minute < 26 * 60 + 30) || hallMovement || hallCorridorPresence;
  const signalFlicker = game.night && !signalLost && ((minute >= 23 * 60 + 50 && minute < 23 * 60 + 55) || (minute >= 27 * 60 + 40 && minute < 27 * 60 + 50));
  const inspect = () => {
    if (signalLost) {
      onNotice('На мониторе нет изображения. Электрическое реле щёлкает, но питание камеры ещё не восстановилось.');
      return;
    }
    onInspect(active);
    const messages: Record<string,string> = {
      parking: anomaly ? 'На парковке неподвижно стоит человек. Камера не фиксирует ни одного движения.' : 'Мокрый асфальт отражает вывеску мотеля. У обочины никого нет.',
      hall: hallCorridorPresence && corridorPresenceRoom ? 'В конце коридора стоит постоялец из номера ' + corridorPresenceRoom + '. Его дверь закрыта, а на записи он не двигается.' : hallMovement && movementRoom ? 'Коридор пуст. Под дверью номера ' + movementRoom + ' движется тень, хотя дверь не открывается.' : 'Коридор пуст. Свет у номера 04 иногда мерцает.',
      laundry: 'Сушильная машина остановилась. Дверца медленно покачивается.',
      stairs: 'Запасная дверь закрыта. На полу виден мокрый след.'
    };
    onNotice(signalLost ? 'На мониторе нет изображения. Слышен тихий щелчок реле, хотя система не должна отключаться.' : hallMovement || hallCorridorPresence ? messages.hall : hallShadow ? 'На одном кадре в конце коридора виден силуэт. Следующий кадр снова пуст.' : messages[active]);
  };
  return <section className="camera-room">
    <img className="security-room-art" src="/assets/backgrounds/security-room-portrait.svg" alt="" aria-hidden="true"/>
    <div className="cctv-header"><div><span className="rec-dot"/><b>SECURITY MONITOR</b><small>ANALOG SYSTEM · 1991</small></div><strong>{time}<small>LOCAL TIME</small></strong></div>
    <div className="cctv-main">
      <div className={'cctv-picture scene-'+active+(anomaly?' anomaly':'')+(signalLost?' signal-lost':'')+(signalFlicker?' signal-flicker':'')} role="img" aria-label={'Изображение камеры '+selected.place}>
        <div className="cctv-scene">
          {active === 'parking' && <><div className="cctv-sky"/><div className="cctv-motel"><i/><i/><i/><b>VACANCY</b></div><div className="cctv-road"/><div className="cctv-puddle"/></>}
          {active === 'hall' && <><div className="hall-wall"/><div className="hall-floor"/><div className="hall-doors"><i>02</i><i>03</i><i>04</i><i>05</i></div><div className="hall-light"/></>}
          {active === 'laundry' && <><div className="laundry-wall"/><div className="washer"><i/><i/></div><div className="laundry-sink"/></>}
          {active === 'stairs' && <><div className="exit-door"><b>EXIT</b></div><div className="exit-floor"/><div className="exit-shadow"/></>}
          {anomaly && <div className="parking-figure"><i/><b/></div>}{hallShadow && <div className="hall-figure"><i/><b/></div>}{game.activeEvent === 'corridor-intruder' && active === 'hall' && <div className="intruder-figure"><i/><b/><em/></div>}
        </div>
        <div className="cctv-scanlines"/><div className="cctv-noise"/>{signalLost && <div className="signal-lost-label">NO SIGNAL <small>CAM 0{cameras.findIndex(camera => camera.id === active) + 1} · CONNECTION LOST</small></div>}{signalFlicker && <div className="signal-flicker-label">SIGNAL INTERFERENCE</div>}
        <div className="cctv-overlay"><span>CAM 0{cameras.findIndex(c=>c.id===active)+1} / {selected.status}</span><span>{time}:43</span></div>
        <div className="cctv-crosshair">+</div>
        {anomaly && <div className="signal-warning">MOTION DETECTED</div>}{hallShadow && <div className="signal-warning">FRAME DIFFERENCE</div>}
      </div>
      <div className="camera-meta"><b>{selected.place}</b><span>{scanned.includes(active) ? 'ПРОВЕРЕНО' : 'ОЖИДАЕТ ПРОВЕРКИ'} · {game.night ? 'LIVE' : 'STANDBY'}</span></div>
    </div>
    <div className="camera-selector">{cameras.map((camera,i)=><button key={camera.id} className={active===camera.id?'selected':''} onClick={()=>setActive(camera.id)}><span>0{i+1}</span><b>{camera.label}</b><small>{isCameraSignalLost(game, camera.id)?'NO SIGNAL':scanned.includes(camera.id)?'VIEWED':'SIGNAL OK'}</small></button>)}</div>
    <div className="camera-actions"><button className="secondary-action" onClick={inspect}> <Camera size={15}/> Осмотреть кадр</button><button className="primary" disabled={!game.night || !!game.activeEvent || game.nightMinute >= 29 * 60 + 59} onClick={onAdvance}><ShieldAlert size={16}/>{game.activeEvent ? 'Разберись с событием' : game.night ? 'Сканировать · +20 мин.' : 'Ожидание ночной смены'}</button></div>
    {active === 'hall' && hallCorridorPresence && corridorPresenceRoom && <div className="camera-record"><div><b>ПОСТОЯЛЕЦ В КОРИДОРЕ · {corridorPresenceRoom}</b><small>{scanned.includes('hall') ? 'КАДР МОЖНО СОХРАНИТЬ' : 'СНАЧАЛА ОСМОТРИ КАДР'}</small></div><button disabled={!scanned.includes('hall')} onClick={onRecordCorridor}>СОХРАНИТЬ КАДР</button></div>}
    {active === 'hall' && hallMovement && movementRoom && <div className="camera-record"><div><b>ДВИЖЕНИЕ ЗА ДВЕРЬЮ · {movementRoom}</b><small>{scanned.includes('hall') ? 'ЗАПИСЬ ДОСТУПНА' : 'СНАЧАЛА ОСМОТРИ КАДР'}</small></div><button disabled={!scanned.includes('hall')} onClick={onRecordMovement}>СОХРАНИТЬ КАДР</button></div>}
    {active === 'parking' && anomaly && <div className="camera-record"><div><b>НЕСООТВЕТСТВИЕ В КАДРЕ</b><small>{game.flags.includes('camera-recorded-figure') ? 'ЗАПИСЬ СОХРАНЕНА В ДЕЛО' : scanned.includes('parking') ? 'ОБЪЕКТ ДОСТУПЕН ДЛЯ ФИКСАЦИИ' : 'СНАЧАЛА ОСМОТРИ КАДР'}</small></div><button disabled={!scanned.includes('parking') || game.flags.includes('camera-recorded-figure')} onClick={onRecord}>{game.flags.includes('camera-recorded-figure') ? 'ЗАПИСАНО ✓' : 'СОХРАНИТЬ КАДР'}</button></div>}
    <p className="camera-footnote">Камеры записывают изображение с задержкой. Иногда запись показывает то, чего нет перед глазами.</p>
  </section>;
}

export default CameraRoom;
