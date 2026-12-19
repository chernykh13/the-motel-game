import { useEffect, useRef, useState } from 'react';
import { BookOpen, Camera, FileText, Moon, Phone, Save, ShieldAlert, Sun, Wallet, X, ArrowLeft, ArrowRight, ArrowUpRight, DoorOpen, Volume2, VolumeX } from 'lucide-react';
import {
  STORAGE_KEY, createInitialState, advanceShift, advanceDayTime, advanceNightTime, appendJournal, cleanRoom, formatNightTime, inspectGuest, questionGuestAboutObservation, pressGuestContradiction, getGuestRequest, resolveGuestRequest, getRoomServiceIssue, resolveRoomServiceIssue, getResidentForRoom, getResidentDialogue, resolveResidentConversation, getResidentCorridorRoom, resolveResidentCorridorEncounter, isRoomLightOn, toggleRoomLight, checkResidentRoomDoor,
  loadGame, resolveGuest, resolveNightEvent, resolveGuestNightIncident, resolveMaintenanceNightEvent, resolveConfessionEcho, isRegularGuest, serializeGame, verifyGuestDocuments, washLaundry, LAUNDRY_WASH_MINUTES, getShiftForecast, getLastShiftReport, getActiveNightEvent, resolveRoom08NightEvent, repairMaintenance, MAINTENANCE_REPAIR_COST, MAINTENANCE_PATCH_COST, ROOM_CLEANING_MINUTES, MAINTENANCE_PATCH_MINUTES, MAINTENANCE_REPAIR_MINUTES, getMaintenanceWarnings, isCameraSignalLost, type MaintenanceSystem,
  discoverEvidence, inspectRoom08, inspectCamera, recordCameraFigure, recordResidentMovement, recordResidentCorridorMovement, takeInventoryItem, useInventoryItem, canUseInventoryItem, resolvePhoneWhisper, guestGreeting, guestDocumentAssessment, confrontGuestLie, type Evidence, type Entry, type GameState, type InventoryItem, type RoomServiceIssue
} from './game/engine';


function AmbientAudio({ night, phoneRinging, cameraInterference }: { night: boolean; phoneRinging: boolean; cameraInterference: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const audio = useRef<{ context: AudioContext; master: GainNode; rain: GainNode; drone: GainNode } | null>(null);
  const ringTimer = useRef<number | null>(null);
  const staticTimer = useRef<number | null>(null);

  useEffect(() => {
    const current = audio.current;
    if (!current) return;
    current.rain.gain.setTargetAtTime(night ? 0.105 : 0.07, current.context.currentTime, 1.8);
    current.drone.gain.setTargetAtTime(night ? 0.032 : 0.012, current.context.currentTime, 2.4);
  }, [night]);

  useEffect(() => {
    if (!enabled || !phoneRinging || !audio.current) {
      if (ringTimer.current !== null) window.clearInterval(ringTimer.current);
      ringTimer.current = null;
      return;
    }
    const ring = () => {
      const context = audio.current?.context;
      const master = audio.current?.master;
      if (!context || !master || context.state !== 'running') return;
      [0, 0.42].forEach(offset => {
        const start = context.currentTime + offset;
        const oscillator = context.createOscillator();
        const tone = context.createGain();
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(440, start);
        oscillator.frequency.setValueAtTime(480, start + 0.015);
        tone.gain.setValueAtTime(0.0001, start);
        tone.gain.linearRampToValueAtTime(0.045, start + 0.025);
        tone.gain.setValueAtTime(0.045, start + 0.23);
        tone.gain.exponentialRampToValueAtTime(0.0001, start + 0.31);
        oscillator.connect(tone);
        tone.connect(master);
        oscillator.start(start);
        oscillator.stop(start + 0.33);
      });
    };
    ring();
    ringTimer.current = window.setInterval(ring, 3600);
    return () => {
      if (ringTimer.current !== null) window.clearInterval(ringTimer.current);
      ringTimer.current = null;
    };
  }, [enabled, phoneRinging]);

  useEffect(() => {
    if (!enabled || !cameraInterference || !audio.current) {
      if (staticTimer.current !== null) window.clearInterval(staticTimer.current);
      staticTimer.current = null;
      return;
    }
    const burst = () => {
      const context = audio.current?.context;
      const master = audio.current?.master;
      if (!context || !master || context.state !== 'running') return;
      const duration = 0.22;
      const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * 0.8;
      const source = context.createBufferSource();
      source.buffer = buffer;
      const highpass = context.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 720;
      const lowpass = context.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 4200;
      const envelope = context.createGain();
      const start = context.currentTime;
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.linearRampToValueAtTime(0.055, start + 0.018);
      envelope.gain.setValueAtTime(0.035, start + 0.11);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      source.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(envelope);
      envelope.connect(master);
      source.start(start);
      source.stop(start + duration);
    };
    burst();
    staticTimer.current = window.setInterval(burst, 2600);
    return () => {
      if (staticTimer.current !== null) window.clearInterval(staticTimer.current);
      staticTimer.current = null;
    };
  }, [enabled, cameraInterference]);
  const toggle = () => {
    if (enabled) {
      void audio.current?.context.suspend();
      setEnabled(false);
      return;
    }
    if (!audio.current) {
      const context = new AudioContext();
      const master = context.createGain();
      master.gain.value = 0.72;
      master.connect(context.destination);

      const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * 0.55;
      const noise = context.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const rainFilter = context.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 1050;
      rainFilter.Q.value = 0.35;
      const rain = context.createGain();
      rain.gain.value = night ? 0.105 : 0.07;
      noise.connect(rainFilter);
      rainFilter.connect(rain);
      rain.connect(master);
      noise.start();

      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = 53;
      const droneFilter = context.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 115;
      const drone = context.createGain();
      drone.gain.value = night ? 0.032 : 0.012;
      oscillator.connect(droneFilter);
      droneFilter.connect(drone);
      drone.connect(master);
      oscillator.start();
      audio.current = { context, master, rain, drone };
    }
    void audio.current.context.resume();
    setEnabled(true);
  };

  return <button className={enabled ? 'sound-toggle enabled' : 'sound-toggle'} onClick={toggle} aria-pressed={enabled} aria-label={enabled ? 'Выключить атмосферный звук' : 'Включить атмосферный звук'} title={enabled ? 'Атмосферный звук включён' : 'Включить атмосферный звук'}>
    {enabled ? <Volume2 size={15}/> : <VolumeX size={15}/>}<span>{enabled ? 'ЗВУК ВКЛ' : 'ЗВУК ВЫКЛ'}</span>
  </button>;
}


function LobbyScene({ time, night, hasGuest, guestId, guestMood, onNotice, onGuest, onPhone, onBook, onNavigate }: { time: string; night: boolean; hasGuest: boolean; guestId: string | null; guestMood: 'neutral' | 'wary' | 'guarded'; onNotice: (message: string) => void; onGuest: () => void; onPhone: () => void; onBook: () => void; onNavigate: (target: string) => void }) {
  const [activeObject, setActiveObject] = useState<string | null>(null);
  const objectInfo: Record<string, { title: string; hint: string; action: string }> = {
    window: { title: 'ОКНО', hint: night ? 'Дождь стучит по стеклу. За парковкой почти ничего не разобрать.' : 'Старая трасса 9 теряется за дождём.', action: 'Вглядеться наружу' },
    book: { title: 'КНИГА РЕГИСТРАЦИИ', hint: 'Потёртая книга учёта постояльцев лежит раскрытой на стойке.', action: 'Открыть книгу' },
    keys: { title: 'КЛЮЧИ ОТ НОМЕРОВ', hint: 'На крючках висят ключи от свободных комнат. Один крючок пуст.', action: 'Осмотреть ключи' },
    guest: { title: hasGuest ? 'ПОСТОЯЛЕЦ' : 'ПУСТАЯ СТОЙКА', hint: hasGuest ? 'Человек ждёт, пока ты закончишь свои дела.' : 'В холле никого нет. Слышен только дождь.', action: hasGuest ? 'Начать разговор' : 'Осмотреть холл' },
    phone: { title: 'ТЕЛЕФОН', hint: 'Старый аппарат соединён с междугородней линией.', action: 'Подойти к телефону' },
    office: { title: 'КОМНАТА ВЛАДЕЛЬЦА', hint: 'Дверь за стойкой ведёт в личную комнату прежнего хозяина. Он оставил там свои вещи.', action: 'Открыть дверь' }
  };
  const interact = (id: string) => {
    setActiveObject(null);
    if (id === 'window') onNotice(night ? 'За стеклом только дождь. На парковке никого не видно.' : 'Старая трасса 9 почти пуста. Дождь скрывает дальний поворот.');
    else if (id === 'book') onBook();
    else if (id === 'keys') onNotice('На крючках висят ключи от свободных номеров. Один крючок пуст.');
    else if (id === 'guest') { if (hasGuest) onGuest(); else onNotice('У стойки никого нет. В мотеле тихо.'); }
    else if (id === 'phone') onPhone();
    else if (id === 'office') onNavigate('owner-room');
  };
  const selectedObject = activeObject ? objectInfo[activeObject] : null;
  return <div className={`lobby-scene${night ? ' night' : ' evening'}`}>
    <svg viewBox="0 0 360 640" role="img" aria-label="Интерьер старого семейного мотеля: стойка регистрации, дождливое окно и тёплая лампа" preserveAspectRatio="xMidYMid slice">
      <image href="/assets/backgrounds/reception-portrait.svg" x="0" y="0" width="360" height="640" preserveAspectRatio="none"/>
      <g className={`lobby-guest${hasGuest ? " waiting" : ""}${hasGuest ? " mood-" + guestMood : ""}`}>
        <ellipse cx="180" cy="420" rx="47" ry="7" fill="#080807" opacity=".65"/>
        <image href={guestId === 'bell' ? (guestMood !== 'neutral' ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : guestId === 'miller' ? (guestMood === 'wary' ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : guestId === 'june' ? '/assets/characters/june-holloway.svg' : guestId === 'frank' ? '/assets/characters/frank-dwyer.svg' : guestId === 'nora' ? '/assets/characters/nora-whitcomb.svg' : (guestMood === 'wary' ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} x="130" y="205" width="100" height="220" preserveAspectRatio="xMidYMax meet" role="img" aria-label={guestId === 'june' ? 'Джун Холлоуэй у стойки регистрации' : guestId === 'frank' ? 'Фрэнк Двайер у стойки регистрации' : guestId === 'nora' ? 'Нора Уиткомб у стойки регистрации' : guestId === 'bell' ? 'Мистер Белл у стойки регистрации' : guestId === 'miller' ? 'Томас Миллер у стойки регистрации' : 'Эвелин Харпер у стойки регистрации'}/>
      </g>
      <g transform="translate(264 22)">
        <rect width="72" height="30" rx="2" fill="#171714" stroke="#806a49"/>
        <text x="36" y="20" textAnchor="middle" fill="#c4a878" fontSize="13" fontFamily="monospace">{time}</text>
      </g>
      <g className="rain-streaks" opacity=".38" stroke="#c3d0ca" strokeWidth="1.5">
        <path d="M42 148L32 205M76 155L65 222M112 149L102 208M151 158L140 221M192 153L180 218M226 156L215 219M267 154L255 220M301 160L290 222"/>
      </g>
      <ellipse className="lamp-aura" cx="73" cy="403" rx="72" ry="66" fill="#e9b55b" opacity=".1"/>
      
    </svg>
    {(['window','book','keys','guest','phone','office'] as const).map(id => <button key={id} className={`scene-hotspot hotspot-${id}${activeObject === id ? ' selected' : ''}`} aria-label={objectInfo[id].title} aria-expanded={activeObject === id} onClick={() => { if (id === 'guest' || id === 'book' || id === 'phone' || id === 'office') interact(id); else setActiveObject(activeObject === id ? null : id); }}><span className="hotspot-pip"/>{activeObject === id && <span className="hotspot-tag">{objectInfo[id].title}</span>}</button>)}
    <ScenePortals exits={[{id:'rooms',label:'КОРИДОР',side:'left'},{id:'parking',label:'ВЫХОД НА ПАРКОВКУ',side:'right'}]} onNavigate={onNavigate}/>
    {selectedObject && activeObject && <div className={`scene-interaction scene-interaction-${activeObject}`} role="group" aria-label={selectedObject.title}>
      <button className="scene-interaction-close" aria-label="Закрыть" onClick={() => setActiveObject(null)}>×</button>
      <small>{selectedObject.title}</small><p>{selectedObject.hint}</p>
      <button className="scene-interaction-action" onClick={() => interact(activeObject)}>{selectedObject.action} <span>→</span></button>
    </div>}
  </div>;
}


function CameraRoom({ game, time, onAdvance, onNotice, onInspect, onRecord, onRecordMovement, onRecordCorridor }: { game: GameState; time: string; onAdvance: () => void; onNotice: (message: string) => void; onInspect: (cameraId: string) => void; onRecord: () => void; onRecordMovement: () => void; onRecordCorridor: () => void }) {
  const cameras = [
    { id: 'parking', label: 'PARKING', place: 'ВЪЕЗД С ТРАССЫ 9', status: 'OUTDOOR' },
    { id: 'hall', label: 'HALLWAY', place: 'ГОСТЕВОЙ КОРИДОР', status: 'INDOOR' },
    { id: 'laundry', label: 'LAUNDRY', place: 'ПРАЧЕЧНАЯ', status: 'SERVICE' },
    { id: 'stairs', label: 'BACK DOOR', place: 'ЧЁРНЫЙ ВЫХОД', status: 'REAR' }
  ] as const;
  const [active, setActive] = useState<'parking' | 'hall' | 'laundry' | 'stairs'>('parking');
  const scanned = cameras.filter(camera => game.flags.includes('camera-viewed-' + camera.id)).map(camera => camera.id);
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
          {anomaly && <div className="parking-figure"><i/><b/></div>}{hallShadow && <div className="hall-figure"><i/><b/></div>}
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


function CorridorScene({ game, onEnter, onNavigate, onEncounter, onInspectRoom08, selectedItem, onUseItem }: { game: GameState; onEnter: (id: string) => void; onNavigate: (target: string) => void; onEncounter: (roomId: string, decision: 'approach' | 'wait') => void; onInspectRoom08: () => void; selectedItem: InventoryItem | null; onUseItem: (id: string, targetId: string, targetLabel: string) => void }) {
  const [selected, setSelected] = useState('04');
  const [encounterOpen, setEncounterOpen] = useState(false);
  const [room08Open, setRoom08Open] = useState(false);
  const hasRoom08Clue = game.evidence.some(item => item.id === 'room-08-door-anomaly');
  const room08Unlocked = game.flags.includes('room-08-unlocked');
  const status = game.rooms[selected];
  const serviceIssue = getRoomServiceIssue(game, selected);
  const corridorPresenceRoom = getResidentCorridorRoom(game);
  const touchDoor = (id: string) => {
    if (selected === id) onEnter(id);
    else setSelected(id);
  };
  return <section className="corridor-room">
    <div className="corridor-scene" aria-label="Коридор гостевых номеров старого мотеля">
      <img className="corridor-art" src="/assets/backgrounds/corridor-portrait.svg" alt="" aria-hidden="true"/>
      <div className="corridor-doors">
        {Object.entries(game.rooms).slice(0,4).map(([id,state])=><button key={id} className={'corridor-door '+state+(getRoomServiceIssue(game,id)?' service-needed':'')+(game.flags.includes('resident-movement-room-'+id)?' movement-needed':'')+(selected===id?' chosen':'')} onClick={()=>touchDoor(id)} aria-label={'Номер '+id+', '+state}><span>{id}</span><i/><small>{state==='occupied'?(getRoomServiceIssue(game,id)?'!':'●'):state==='dirty'?'!':'—'}</small></button>)}
      </div>
      <div className="corridor-doors far">
        {Object.entries(game.rooms).slice(4).map(([id,state])=><button key={id} className={'corridor-door '+state+(getRoomServiceIssue(game,id)?' service-needed':'')+(game.flags.includes('resident-movement-room-'+id)?' movement-needed':'')+(selected===id?' chosen':'')} onClick={()=>touchDoor(id)} aria-label={'Номер '+id+', '+state}><span>{id}</span><i/><small>{state==='occupied'?(getRoomServiceIssue(game,id)?'!':'●'):state==='dirty'?'!':'—'}</small></button>)}
      </div>
      {corridorPresenceRoom && <button className="corridor-visitor" onClick={()=>setEncounterOpen(!encounterOpen)} aria-label="Подойти к силуэту в коридоре"><i/><span>...</span></button>}
      {game.evidence.some(item => item.id === 'owner-letter-sealed') && <button className="room08-inspect-hotspot" onClick={()=>setRoom08Open(!room08Open)} aria-label="Осмотреть дверь номера 08"><span>08</span></button>}
      {room08Open && <div className="room08-interaction"><button className="room08-close" onClick={()=>setRoom08Open(false)} aria-label="Закрыть">×</button><small>ЗАКРЫТЫЙ НОМЕР · 08</small><b>{room08Unlocked ? 'Замок поддался.' : hasRoom08Clue ? 'За дверью снова тихо.' : 'У двери нет таблички о ремонте.'}</b><p>{room08Unlocked ? 'Дверь открыта. За ней видна та же комната, что на старой фотографии, хотя её не должно существовать.' : hasRoom08Clue ? 'Ты уже слышал ответ с другой стороны. Ручка неподвижна.' : 'Ключа от этого номера нет на стойке. В коридоре не слышно ни шагов, ни дыхания.'}</p>{room08Unlocked ? <button className="primary" onClick={()=>{onEnter('08');setRoom08Open(false);}}>Войти в номер 08</button> : selectedItem?.id === 'room-08-key' ? <button className="primary" onClick={()=>{onUseItem(selectedItem.id,'room-08-door','Дверь 08');setRoom08Open(false);}}>Повернуть ключ</button> : <button className="primary" disabled={hasRoom08Clue} onClick={()=>{onInspectRoom08();setRoom08Open(false);}}>{hasRoom08Clue ? 'УЛИКА СОХРАНЕНА' : 'Коснуться ручки'}</button>}</div>}
      <div className="corridor-vignette"/>
      <ScenePortals exits={[{id:'desk',label:'РЕСЕПШЕН',side:'left'},{id:'laundry',label:'ПРАЧЕЧНАЯ',side:'right'},{id:'parking',label:'ПАРКОВКА',side:'right'}]} onNavigate={onNavigate}/>
    </div>
    {corridorPresenceRoom && encounterOpen && <div className="corridor-encounter"><small>01:10 · КОРИДОР · НОМЕР {corridorPresenceRoom}</small><b>Постоялец стоит в конце коридора.</b><p>Дверь его номера закрыта. Ты слышишь тихое дыхание, но не можешь разобрать, кто перед тобой.</p><div><button onClick={()=>{onEncounter(corridorPresenceRoom,'wait');setEncounterOpen(false);}}>Остаться на месте</button><button className="primary" onClick={()=>{onEncounter(corridorPresenceRoom,'approach');setEncounterOpen(false);}}>Позвать его</button></div></div>}
    <div className="corridor-title"><div><small>ВЫБРАННАЯ ДВЕРЬ · ПОВТОРНОЕ НАЖАТИЕ — ВОЙТИ</small><b>НОМЕР {selected}</b></div><span className={'room-state '+status}>{status==='free'?'СВОБОДЕН':status==='occupied'?'ГОСТЬ ВНУТРИ':'ТРЕБУЕТ УБОРКИ'}</span></div>
    <p className="corridor-detail">{corridorPresenceRoom ? 'В конце коридора стоит человек. Его дверь закрыта, но ты уверен, что видел его в комнате совсем недавно.' : status==='free'?'За этой дверью тихо. Номер подготовлен для нового постояльца.':status==='occupied'?(game.flags.includes('resident-movement-room-'+selected)?'Ночью из этого номера доносились шаги, хотя дверь не открывалась. Стоит проверить кровать и запись камеры.':serviceIssue?'Гость просит о помощи: '+serviceIssue.title+'. Войди в номер и осмотри нужный предмет.':'Из-за двери доносится едва различимое движение. Гость ещё внутри.'):'На полу видны мокрые следы. Номер ждёт уборки.'}</p>
    <div className="corridor-legend"><span><i className="free-dot"/> Свободен</span><span><i className="busy-dot"/> Занят</span><span><i className="dirty-dot"/> Нужна уборка</span></div>
    <p className="corridor-note">Ночью коридор кажется длиннее. Иногда звук шагов приближается, хотя двери остаются закрытыми.</p>
  </section>;
}


function ParkingScene({ game, onNotice, onEvidence, onNavigate, onTakeItem, inventory, selectedItem, onUseItem }: { game: GameState; onNotice: (message: string) => void; onEvidence: (evidence: Evidence) => void; onNavigate: (target: string) => void; onTakeItem: (item: Omit<InventoryItem, 'usedAt'>) => void; inventory: InventoryItem[]; selectedItem: InventoryItem | null; onUseItem: (id: string, targetId: string, targetLabel: string) => void }) {
  const [checked, setChecked] = useState<string[]>([]);
  const [activeSpot, setActiveSpot] = useState<string | null>(null);
  const isNight = game.night;
  const figure = isNight && game.flags.includes('parking-figure');
  const spots = [
    {id:'car',label:'Машина у въезда', detail:'Старый седан стоит у самого края парковки. Двигатель холодный, но на лобовом стекле нет ни капли дождя — будто кто-то только что вытер его изнутри.'},
    {id:'sign',label:'Вывеска мотеля',detail:'Неоновая буква «M» мигает через раз. На секунду кажется, что вывеска складывается в другое слово, но свет снова выравнивается.'},
    {id:'road',label:'Трасса 9',detail:'Мокрая дорога уходит в темноту. Машин не видно. Шум дождя иногда напоминает далёкий работающий мотор.'},
    {id:'booth',label:'Служебный щиток',detail:'Металлическая дверца заперта. Внутри щёлкает реле, хотя наружный свет работает без перебоев.'},
    {id:'drain',label:'Водосток',detail:'У решётки лежит свежая сигарета. Бумага ещё сухая, хотя вокруг всё залито дождём.'},
    {id:'figure',label:'Тёмный силуэт',detail:figure?(game.flags.includes('followed-warning')?'На камере человек стоит спиной к мотелю. Он не приближается к двери и не поворачивает головы.':'Между двумя фонарями стоит человек. Ты моргаешь — и видишь только пустое место. На мокром асфальте нет следов.'):'Между фонарями никого нет. Только тень от дорожного знака вытянулась слишком далеко.'}
  ];
  const inspect = (item: typeof spots[number]) => { setChecked(p=>p.includes(item.id)?p:[...p,item.id]); onNotice(item.detail); if (item.id === 'drain') onEvidence({ id:'parking-cigarette', title:'Сухая сигарета', detail:'У водостока лежит свежая сигарета. Бумага совершенно сухая, хотя асфальт вокруг залит дождём. Кто-то стоял здесь совсем недавно — или дождь не касается этого предмета.', location:'Парковка · водосток' }); setActiveSpot(null); };
  const selectedSpot = spots.find(item => item.id === activeSpot);
  return <section className="parking-scene-wrap">
    <div className="parking-heading"><div><small>OUTSIDE · ROUTE 9</small><h2>Парковка мотеля</h2></div><span>{isNight?'НОЧЬ · ДОЖДЬ':'ВЕЧЕР · ДОЖДЬ'}</span></div>
    <div className={'parking-art '+(isNight?'night':'day')+(figure?' figure-seen':'')}>
      <img className="parking-artwork" src="/assets/backgrounds/parking-portrait.svg" alt="" aria-hidden="true"/>
      <div className="parking-figure-shadow"/>
      <div className="parking-rain"/>
      <div className="parking-grain"/>
      {spots.map(item=><button key={item.id} className={'parking-hotspot spot-'+item.id+(checked.includes(item.id)?' checked':'')+(activeSpot===item.id?' selected':'')} aria-label={'Выбрать: '+item.label} aria-expanded={activeSpot===item.id} onClick={()=>setActiveSpot(activeSpot===item.id?null:item.id)}><span>{checked.includes(item.id)?'✓':'+'}</span></button>)}
      <ScenePortals exits={[{id:'desk',label:'ВОЙТИ В МОТЕЛЬ',side:'left'}]} onNavigate={onNavigate}/>
      {selectedSpot && <div className={'world-object-card parking-object-card spot-card-'+selectedSpot.id} role="group" aria-label={selectedSpot.label}>
        <button className="world-object-close" aria-label="Закрыть" onClick={()=>setActiveSpot(null)}>×</button>
        <small>ОБЪЕКТ · OUTSIDE</small><b>{selectedSpot.label}</b><p>{selectedSpot.detail}</p>
        <button className="world-object-action" onClick={()=>inspect(selectedSpot)}>{checked.includes(selectedSpot.id)?'Осмотреть ещё раз':'Осмотреть'} <span>→</span></button>
        {selectedSpot.id === 'drain' && !inventory.some(item=>item.id==='dry-cigarette') && <button className="world-object-take" onClick={()=>{onTakeItem({id:'dry-cigarette',title:'Сухая сигарета',detail:'Свежая сигарета с совершенно сухой бумагой. Найдена у водостока во время дождя.',source:'Парковка · водосток'});setActiveSpot(null);}}>Взять предмет <span>＋</span></button>}
        {selectedItem && <button className="world-object-use" onClick={()=>onUseItem(selectedItem.id, selectedSpot.id, selectedSpot.label)}>Применить «{selectedItem.title}» здесь</button>}
      </div>}
    </div>
    <div className="parking-caption"><span><i/> КАМЕРА 01 · НАРУЖНОЕ НАБЛЮДЕНИЕ</span><span>{isNight?'IR / 03:17':'NATURAL LIGHT'}</span></div>
    <p className="parking-intro">Коснись предмета в окружении, чтобы осмотреть его. За пределами света фонарей начинается непроглядная темнота.</p>
    <div className="parking-footnote">Дверь обратно в мотель не заперта. Если снаружи станет не по себе, лучше вернуться внутрь.</div>
  </section>;
}

function GuestRoomScene({ game, roomId, onClean, onNotice, onEvidence, onNavigate, onTakeItem, inventory, selectedItem, onUseItem, serviceIssue, onResolveServiceIssue, onResidentDecision, onToggleLight, onCheckDoor }: { game: GameState; roomId: string; onClean: () => void; onNotice: (message: string) => void; onEvidence: (evidence: Evidence) => void; onNavigate: (target: string) => void; onTakeItem: (item: Omit<InventoryItem, 'usedAt'>) => void; inventory: InventoryItem[]; selectedItem: InventoryItem | null; onUseItem: (id: string, targetId: string, targetLabel: string) => void; serviceIssue: RoomServiceIssue | null; onResolveServiceIssue: () => void; onResidentDecision: (decision: 'ask' | 'leave') => void; onToggleLight: () => void; onCheckDoor: () => void }) {
  const status = game.rooms[roomId];
  const [inspected, setInspected] = useState<string[]>([]);
  const [activeObject, setActiveObject] = useState<string | null>(null);
  const [showResident, setShowResident] = useState(false);
  const resident = getResidentForRoom(game, roomId);
  const residentDialogue = getResidentDialogue(game, roomId);
  const movementIncident = game.night && game.flags.includes('resident-movement-room-' + roomId);
  const roomLightOn = isRoomLightOn(game, roomId);
  const residentVisible = !game.night || game.nightMinute < 24 * 60 || game.nightMinute >= 26 * 60 + 30;
  const lateNight = game.night && game.nightMinute >= 26 * 60;
  const anomaly = lateNight && roomId === '04' && game.flags.includes('parking-figure');
  const objects = [
    { id:'bed', label:'Кровать', detail: movementIncident ? 'Покрывало неподвижно, но под кроватью слышен медленный скрип. Кажется, шаги в коридоре всё это время были внутри комнаты.' : status === 'occupied' ? 'Покрывало смято. Гость, похоже, не спит.' : status === 'dirty' ? 'Простыни сбиты, на краю матраса темнеет влажное пятно.' : 'Постель аккуратно застелена. На подушке осталась едва заметная вмятина.' },
    { id:'phone', label:'Телефон', detail: 'Старый телефонный аппарат. Провод уходит в стену; на корпусе нет номера службы приёма.' },
    { id:'light-switch', label:'Выключатель', detail: roomLightOn ? 'Старый выключатель с потемневшей пластиковой клавишей. Лампа под потолком гудит чуть громче обычного.' : 'Клавиша опущена. Из темноты слышно, как кто-то медленно проводит ногтем по внутренней стороне двери.' },
    { id:'door', label:'Входная дверь', detail: game.night && status === 'occupied' ? 'Замок старый, цепочка натянута. Ты не уверен, что с другой стороны коридор пуст.' : 'Дверь ведёт обратно в коридор. На внутренней стороне возле ручки видны свежие царапины.' },
    { id:'closet', label:'Шкаф', detail: status === 'occupied' ? 'За дверцей виднеется одежда постояльца. Ты не станешь трогать чужие вещи.' : 'Пустой шкаф пахнет древесиной и средством от моли.' },
    { id:'window', label:'Окно', detail: anomaly ? 'В стекле отражается силуэт у двери. Ты оборачиваешься — комната пуста.' : 'За окном парковка и мокрая трасса. В стекле отражается только тусклая лампа.' },
    { id:'bath', label:'Ванная', detail: status === 'dirty' ? 'Кран капает. На плитке тянется грязный след к сливу.' : 'В ванной холодно. Зеркало запотело по краям, хотя вода выключена.' },
    { id:'table', label:'Тумбочка', detail: 'На тумбочке лежит рекламная карточка мотеля. На обороте карандашом выведено: «Не отвечай, если позвонят изнутри».' }
  ];
  const inspectObject = (item: typeof objects[number]) => {
    setInspected(prev => prev.includes(item.id) ? prev : [...prev, item.id]);
    onNotice(item.detail);
    if (item.id === 'bed' && movementIncident) onEvidence({ id:'resident-movement-room-'+roomId, title:'Следы внутри номера '+roomId, detail:'На ковре у кровати видны две влажные полосы, будто кто-то стоял босиком, не оставляя обычных отпечатков. Постоялец утверждает, что всю ночь не вставал.', location:'Номер '+roomId+' · кровать' });
    if (item.id === 'table') onEvidence({ id:'room-card-warning', title:'Записка на рекламной карточке', detail:'На обороте рекламной карточки мотеля карандашом написано: «Не отвечай, если позвонят изнутри». Почерк торопливый, но надпись сделана недавно.', location:'Номер '+roomId+' · тумбочка' });
    if (item.id === 'window' && anomaly) onEvidence({ id:'room-window-reflection', title:'Отражение у двери', detail:'В оконном стекле на мгновение появился силуэт прямо за спиной. В комнате никого нет, а дверь заперта изнутри.', location:'Номер '+roomId+' · окно' });
    setActiveObject(null);
  };
  const selectedObject = objects.find(item => item.id === activeObject);
  return <section className="guest-room">
    <div className="guest-room-top"><span>ВНУТРИ НОМЕРА · ROOM {roomId}</span><span>{game.night ? 'NIGHT' : 'EVENING'}</span></div>
    <div className={'room-interior '+status+(!roomLightOn && game.night ? ' room-dark' : '')+(anomaly?' room-anomaly':'')} role="group" aria-label="Интерьер гостевого номера мотеля">
      <img className="room-art" src="/assets/backgrounds/room-07-portrait.svg" alt="" aria-hidden="true"/>
      {status==='dirty' && <div className="room-stain"/>}
      {status==='occupied' && <div className="room-suitcase"/>}
      {anomaly && <div className="room-reflection"/>}
      {!roomLightOn && game.night && <div className="room-darkness" aria-hidden="true"/>}
      <div className="room-vignette"/>
      {resident && residentVisible && <button className={'resident-presence'+((game.guestMemory[resident.id]?.trust ?? 0) < -1 ? ' guarded' : '')} aria-label={'Поговорить с постояльцем: '+resident.name} onClick={()=>setShowResident(!showResident)}><img src={resident.id === 'bell' ? (game.flags.includes('guest-bell-exposed') || (game.guestMemory[resident.id]?.trust ?? 0) < 0 ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : resident.id === 'miller' ? ((game.guestMemory[resident.id]?.trust ?? 0) < 0 ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : ((game.guestMemory[resident.id]?.trust ?? 0) < 0 ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} alt=""/><span>{resident.name}</span></button>}
      {resident && !residentVisible && <div className="resident-absence">{movementIncident ? 'Шаги остановились у двери. Постоялец не отвечает.' : 'В номере слышны шаги. Постоялец не отвечает.'}</div>}
      {resident && showResident && residentVisible && <div className="resident-card" role="group" aria-label="Разговор с постояльцем"><button className="world-object-close" aria-label="Закрыть разговор" onClick={()=>setShowResident(false)}>×</button><small>ПОСТОЯЛЕЦ · ROOM {roomId}</small><b>{resident.name}</b><p>«{residentDialogue}»</p>{game.flags.includes('resident-talked-'+game.day+'-'+roomId) ? <span className="request-result fulfilled">СЕГОДНЯ ВЫ УЖЕ ГОВОРИЛИ</span> : <div className="resident-actions"><button onClick={()=>{onResidentDecision('leave');setShowResident(false);}}>Не беспокоить</button><button className="primary" onClick={()=>{onResidentDecision('ask');setShowResident(false);}}>{game.flags.includes('resident-movement-room-'+roomId) && game.evidence.some(item=>item.id==='resident-movement-room-'+roomId) ? 'Предъявить найденные следы' : 'Спросить, всё ли в порядке'}</button></div>}</div>}

      {objects.map(item=><button key={item.id} className={'room-hotspot object-'+item.id+(inspected.includes(item.id)?' inspected':'')+(activeObject===item.id?' selected':'')} aria-label={'Выбрать: '+item.label} aria-expanded={activeObject===item.id} onClick={()=>setActiveObject(activeObject===item.id?null:item.id)}><span>{inspected.includes(item.id)?'✓':''}</span></button>)}
      {status==='dirty' && <button className="room-hotspot object-clean" aria-label="Убрать номер" onClick={onClean}><span>УБРАТЬ</span></button>}
      <ScenePortals exits={[{id:'rooms',label:'В КОРИДОР',side:'right'}]} onNavigate={onNavigate}/>
      {selectedObject && <div className={'world-object-card room-object-card object-card-'+selectedObject.id} role="group" aria-label={selectedObject.label}>
        <button className="world-object-close" aria-label="Закрыть" onClick={()=>setActiveObject(null)}>×</button>
        <small>ОБЪЕКТ · ROOM {roomId}</small><b>{selectedObject.label}</b><p>{selectedObject.detail}</p>
        {serviceIssue && serviceIssue.targetObject === selectedObject.id && <div className="resident-service"><small>ПРОСЬБА ПОСТОЯЛЬЦА</small><b>{serviceIssue.title}</b><p>{serviceIssue.detail}</p><button className="world-object-use" disabled={game.money < serviceIssue.cost} onClick={onResolveServiceIssue}>{serviceIssue.cost > 0 ? 'Устранить · $' + serviceIssue.cost : 'Устранить проблему'}</button></div>}
        {selectedObject.id === 'light-switch' && game.night && <button className="world-object-use" onClick={()=>{onToggleLight();setActiveObject(null);}}>{roomLightOn ? 'Выключить свет' : 'Включить свет'}</button>}
        {selectedObject.id === 'door' && game.night && status === 'occupied' && <button className="world-object-use" disabled={game.flags.includes('room-door-checked-'+game.day+'-'+roomId)} onClick={()=>{onCheckDoor();setActiveObject(null);}}>{game.flags.includes('room-door-checked-'+game.day+'-'+roomId) ? 'УЖЕ ПРОВЕРЕНО' : 'Проверить дверную ручку'}</button>}
        <button className="world-object-action" onClick={()=>inspectObject(selectedObject)}>{inspected.includes(selectedObject.id)?'Осмотреть ещё раз':'Осмотреть'} <span>→</span></button>
        {selectedObject.id === 'table' && !inventory.some(item=>item.id==='warning-card') && <button className="world-object-take" onClick={()=>{onTakeItem({id:'warning-card',title:'Карточка с предупреждением',detail:'Рекламная карточка мотеля. На обороте карандашом написано: «Не отвечай, если позвонят изнутри».',source:'Номер '+roomId+' · тумбочка'});setActiveObject(null);}}>Взять предмет <span>＋</span></button>}
        {selectedItem && <button className="world-object-use" onClick={()=>onUseItem(selectedItem.id, selectedObject.id, selectedObject.label)}>Применить «{selectedItem.title}» здесь</button>}
      </div>}
    </div>
    <div className="room-inspection-heading"><div><small>GUEST ROOM · КОСНИСЬ ПРЕДМЕТА</small><b>НОМЕР {roomId}</b></div><span className={'room-state '+status}>{status==='free'?'ПОДГОТОВЛЕН':status==='occupied'?'ЗАНЯТ':'НЕ УБРАН'}</span></div>
    <p className="room-description">{status==='occupied'?(resident?(residentVisible?'Постоялец находится в комнате. Нажми на его фигуру, чтобы поговорить.':'Из комнаты доносятся шаги, но постоялец не отвечает.'):'В комнате кто-то есть, но ты не можешь разобрать, кто именно.'):status==='dirty'?'После выезда остались следы пребывания. Номер закрыт для новых постояльцев.':'Номер пуст. Всё выглядит привычно, но тишина здесь кажется неестественной.'}</p>
    <p className="corridor-note">Некоторые детали выглядят иначе, если задержать на них взгляд.</p>
  </section>;
}

function LaundryRoom({ game, onWash, onNavigate }: { game: GameState; onWash: () => void; onNavigate: (target: string) => void }) {
  const [selected, setSelected] = useState<'washer'|'basket'|null>(null);
  return <section className="laundry-room">
    <div className="laundry-scene">
      <div className="laundry-ceiling-light"/>
      <div className="laundry-pipes"><i/><i/><i/></div>
      <div className="laundry-shelf"><span>DETERGENT</span><i/><i/><b>SOAP</b></div>
      <button className={'laundry-basket'+(selected==='basket'?' selected':'')} onClick={()=>setSelected(selected==='basket'?null:'basket')} aria-label="Корзина с грязным бельём"><span/><i/><i/><b>LINEN</b></button>
      <button className={'laundry-washer'+(selected==='washer'?' selected':'')} onClick={()=>setSelected(selected==='washer'?null:'washer')} aria-label="Стиральная машина"><span className="washer-panel"><i/><b>04:30</b><i/></span><span className="washer-door"><i/></span><small>WHIRLPOOL · 1989</small></button>
      <div className="laundry-floor"/>
      {selected && <div className="laundry-object-card">
        <small>{selected==='washer'?'WASHER · СТИРАЛЬНАЯ МАШИНА':'LINEN · КОРЗИНА'}</small>
        <b>{selected==='washer'?'Старая стиральная машина':'Грязное бельё'}</b>
        <p>{selected==='washer'?'Барабан ещё держится. Один цикл займёт полчаса и потребует $3 на электричество и моющее средство.':'После выезда гостей бельё складывают сюда. Его нужно постирать, прежде чем использовать для уборки номеров.'}</p>
        {selected==='washer' && <button className="primary" disabled={game.dirtyLaundry<1||game.money<3} onClick={onWash}>Запустить стирку · $3 · 30 мин</button>}
      </div>}
    </div>
    <div className="laundry-stock">
      <div><small>ГРЯЗНОЕ БЕЛЬЁ</small><b>{game.dirtyLaundry}</b><span>загрузок</span></div>
      <div><small>ЧИСТОЕ БЕЛЬЁ</small><b>{game.cleanLaundry}</b><span>комплектов</span></div>
      <p>{game.dirtyLaundry>0?'В корзине ждёт бельё. Нажми на стиральную машину, чтобы запустить цикл.':'Сейчас стирать нечего. Новое грязное бельё появится после выезда постояльцев.'}</p>
    </div>
    <div className="scene-portals"><button className="scene-portal portal-left" onClick={()=>onNavigate('rooms')}><DoorOpen size={15}/><span>ГОСТЕВОЙ КОРИДОР</span><ArrowUpRight size={12}/></button><button className="scene-portal portal-right" onClick={()=>onNavigate('desk')}><DoorOpen size={15}/><span>РЕСЕПШЕН</span><ArrowUpRight size={12}/></button></div>
  </section>;
}

function Room08Scene({ game, onNotice, onEvidence, onNavigate }: { game: GameState; onNotice: (message: string) => void; onEvidence: (evidence: Evidence) => void; onNavigate: (target: string) => void }) {
  const [activeSpot, setActiveSpot] = useState<string | null>(null);
  const spots = [
    { id: 'window', label: 'Окно', left: '7%', top: '12%', width: '37%', height: '36%', detail: 'За окном нет парковки. Там тянется тот же коридор, в котором ты только что стоял. В отражении стекла ты видишь дверь за своей спиной, хотя здесь нет второй двери.', evidence: { id: 'room-08-window', title: 'Окно в коридор', detail: 'За окном номера 08 вместо парковки виден гостевой коридор. На записи камеры этот участок здания отсутствует.', location: 'Номер 08 · окно' } },
    { id: 'mirror', label: 'Зеркало', left: '51%', top: '11%', width: '19%', height: '24%', detail: 'В зеркале комната выглядит почти так же. Только отражение кровати смято, а на её краю кто-то сидит. Когда ты оборачиваешься, кровать пуста.', evidence: { id: 'room-08-mirror', title: 'Отражение в зеркале', detail: 'В зеркале отражается человек на краю кровати. В самой комнате никого нет. Отражение исчезает не сразу, а через несколько секунд после того, как ты отвернулся.', location: 'Номер 08 · зеркало' } },
    { id: 'lamp', label: 'Прикроватная лампа', left: '47%', top: '31%', width: '24%', height: '21%', detail: 'Лампа выключена, но абажур тёплый. На столике лежит тонкий слой пыли, кроме одного чистого круга, будто здесь недавно стоял стакан.', evidence: { id: 'room-08-lamp', title: 'Тёплая лампа', detail: 'Лампа была выключена, но её основание оставалось тёплым. В пыли на столике виден свежий круг от предмета, которого сейчас нет.', location: 'Номер 08 · тумбочка' } },
    { id: 'bed', label: 'Кровать', left: '41%', top: '50%', width: '53%', height: '28%', detail: 'На покрывале видна глубокая вмятина. Она медленно выравнивается, будто кто-то только что поднялся. Матрас тёплый, но постель совершенно сухая.', evidence: { id: 'room-08-bed', title: 'Вмятина на кровати', detail: 'На покрывале осталась глубокая вмятина, которая медленно исчезла на глазах. Матрас тёплый, хотя номер был закрыт и никто не мог в нём находиться.', location: 'Номер 08 · кровать' } },
    { id: 'door', label: 'Внутренняя сторона двери', left: '73%', top: '8%', width: '25%', height: '60%', detail: 'На внутренней стороне двери нацарапаны короткие линии. Их слишком много, чтобы считать. Под последней строкой свежая надпись: «ТЫ УЖЕ ОТВЕТИЛ».', evidence: { id: 'room-08-door-writing', title: 'Надпись на двери', detail: 'На внутренней стороне двери номера 08 нацарапано: «ТЫ УЖЕ ОТВЕТИЛ». Последние буквы прорезаны глубже остальных, словно надпись сделали совсем недавно.', location: 'Номер 08 · дверь' } }
  ];
  const selected = spots.find(spot => spot.id === activeSpot);
  const inspect = (spot: typeof spots[number]) => {
    if (game.evidence.some(item => item.id === spot.evidence.id)) {
      onNotice('Ты уже осматривал этот предмет. Больше ничего не изменилось.');
      setActiveSpot(null);
      return;
    }
    onEvidence(spot.evidence);
    setActiveSpot(null);
  };
  return <section className="room08-scene-wrap">
    <div className="room08-heading"><div><small>ЗАКРЫТОЕ КРЫЛО · ROUTE 9</small><h2>Номер 08</h2></div><span>НЕТ В КНИГЕ ЗАСЕЛЕНИЯ</span></div>
    <div className="room08-interior" aria-label="Интерьер закрытого номера 08">
      <img className="room08-art" src="/assets/backgrounds/room-08-portrait.svg" alt="" aria-hidden="true"/>
      {spots.map(spot => <button key={spot.id} className={'room08-hotspot'+(game.evidence.some(item => item.id === spot.evidence.id) ? ' checked' : '')+(activeSpot === spot.id ? ' selected' : '')} style={{left:spot.left,top:spot.top,width:spot.width,height:spot.height}} aria-label={'Осмотреть: '+spot.label} onClick={()=>setActiveSpot(activeSpot === spot.id ? null : spot.id)}><span>{game.evidence.some(item => item.id === spot.evidence.id) ? '✓' : '+'}</span></button>)}
      <ScenePortals exits={[{id:'rooms',label:'ВЕРНУТЬСЯ В КОРИДОР',side:'left'}]} onNavigate={onNavigate}/>
      {selected && <div className="world-object-card room08-object-card"><button className="world-object-close" onClick={()=>setActiveSpot(null)} aria-label="Закрыть">×</button><small>ОБЪЕКТ · ROOM 08</small><b>{selected.label}</b><p>{selected.detail}</p><button className="world-object-action" onClick={()=>inspect(selected)}>{game.evidence.some(item => item.id === selected.evidence.id) ? 'Осмотреть ещё раз' : 'Зафиксировать улику'} <span>→</span></button></div>}
    </div>
    <p className="room08-scene-note">Дверь за спиной не закрылась. Но коридора больше не видно — только тёмная стена там, где должен быть выход.</p>
  </section>;
}


function OwnerRoomScene({ game, onEvidence, onNavigate, onNotice, onRepair }: { game: GameState; onEvidence: (evidence: Evidence) => void; onNavigate: (target: string) => void; onNotice: (message: string) => void; onRepair: (system: MaintenanceSystem, mode: 'temporary' | 'full') => void }) {
  const [selected, setSelected] = useState<'ledger'|'photo'|'drawer'|'maintenance'|null>(null);
  const hasLedger = game.evidence.some(item => item.id === 'owner-ledger-fragment');
  const hasPhoto = game.evidence.some(item => item.id === 'owner-family-photo');
  const hasLetter = game.evidence.some(item => item.id === 'owner-letter-sealed');
  const drawerOpen = hasLedger && hasPhoto;
  const inspect = (id: 'ledger'|'photo'|'drawer') => {
    setSelected(id);
    if (id === 'ledger' && !hasLedger) {
      onEvidence({ id:'owner-ledger-fragment', title:'Запись в личном журнале владельца', location:'Комната владельца', detail:'На полях старого журнала прежний хозяин несколько раз обвёл номер 08. Последняя запись сделана торопливым почерком: «Не заселять. Если в книге появится чужая подпись — не исправлять её».' });
    } else if (id === 'photo' && !hasPhoto) {
      onEvidence({ id:'owner-family-photo', title:'Старая фотография', location:'Комната владельца', detail:'На фотографии владелец стоит у входа в мотель рядом с семьёй. Снимок датирован 1987 годом. На стекле рамки есть свежая царапина, словно кто-то недавно пытался стереть ещё одну фигуру на заднем плане.' });
    } else if (id === 'drawer' && !drawerOpen) {
      onNotice('Ящик заперт. На замке нет скважины — только маленькое круглое отверстие.');
    } else if (id === 'drawer' && drawerOpen && !hasLetter) {
      onEvidence({ id:'owner-letter-sealed', title:'Запечатанное письмо', location:'Комната владельца · нижний ящик', detail:'В конверте нет адреса и имени. Внутри одна короткая записка: «Если ты читаешь это, значит, мотель снова кому-то принадлежит. Не проверяй номер 08 в одиночку. И никогда не отвечай, если из него назовут тебя по имени».' });
    }
  };
  const details = selected === 'ledger'
    ? { title:'Личный журнал', text:'Пожелтевшие страницы, записи о ремонте и расходах. Несколько строк вырваны с корнем.', action:'Осмотреть записи', done:hasLedger }
    : selected === 'photo'
      ? { title:'Фотография', text:'Семейный снимок в потемневшей рамке. На обороте едва заметна дата: OCT 1987.', action:'Перевернуть фотографию', done:hasPhoto }
      : selected === 'drawer'
        ? { title:'Нижний ящик', text:drawerOpen ? 'Замок поддался. Внутри лежит конверт, которого не было видно раньше.' : 'Ящик заперт. Странно, но на дереве нет следов обычного замка.', action:hasLetter?'В ящике пусто':'Открыть ящик', done:hasLetter }
        : null;
  return <section className="owner-room">
    <div className="owner-scene">
      <div className="owner-wallpaper"/>
      <div className="owner-window"><i/><span>ROUTE 9</span></div>
      <div className="owner-lamp"><i/></div>
      <div className="owner-bookshelf"><i/><i/><i/><b>FILES</b></div>
      <div className="owner-desk"><div className="owner-desk-top"/><div className="owner-desk-front"><i/><i/></div></div>
      <button className={'owner-object owner-ledger'+(selected==='ledger'?' selected':'')} onClick={()=>inspect('ledger')} aria-label="Осмотреть журнал прежнего владельца"><span>LEDGER</span><i/></button>
      <button className={'owner-object owner-photo'+(selected==='photo'?' selected':'')} onClick={()=>inspect('photo')} aria-label="Осмотреть семейную фотографию"><span>1987</span><i/></button>
      <button className={'owner-object owner-drawer'+(selected==='drawer'?' selected':'')} onClick={()=>inspect('drawer')} aria-label="Осмотреть нижний ящик стола"><i/><span>{drawerOpen?'UNLOCKED':'LOCKED'}</span></button>
      <button className={'owner-object owner-maintenance'+(selected==='maintenance'?' selected':'')} onClick={()=>setSelected(selected==='maintenance'?null:'maintenance')} aria-label="Открыть журнал технического обслуживания"><span>MAINTENANCE</span><i/></button>
      <div className="owner-floor"/>
      {selected === 'maintenance' ? <div className="owner-object-card maintenance-card"><button className="owner-card-close" onClick={()=>setSelected(null)} aria-label="Закрыть">×</button><small>МОТЕЛЬ · ТЕХНИЧЕСКОЕ ОБСЛУЖИВАНИЕ</small><b>Состояние систем</b><p>За ночь оборудование изнашивается. Если состояние падает ниже 50%, содержание мотеля обходится дороже.</p>{([{id:'heating',label:'Отопление',cost:MAINTENANCE_REPAIR_COST.heating},{id:'plumbing',label:'Водопровод',cost:MAINTENANCE_REPAIR_COST.plumbing},{id:'electrical',label:'Электрика',cost:MAINTENANCE_REPAIR_COST.electrical}] as const).map(system=>{const condition=game.maintenance[system.id];return <div className="maintenance-row" key={system.id}><div><b>{system.label}</b><span>{condition}% · {condition<50?'требует ремонта':condition<80?'изношено':'исправно'}</span><i><em style={{width:condition+'%'}}/></i></div><div className="maintenance-actions"><button disabled={condition>=100||game.money<MAINTENANCE_PATCH_COST[system.id]} onClick={()=>onRepair(system.id,'temporary')}>ВРЕМЕННО · ${MAINTENANCE_PATCH_COST[system.id]} <small>+15% · {MAINTENANCE_PATCH_MINUTES} МИН</small></button><button disabled={condition>=100||game.money<system.cost} onClick={()=>onRepair(system.id,'full')}>ПОЛНЫЙ · ${system.cost} <small>+45% · {MAINTENANCE_REPAIR_MINUTES} МИН</small></button></div></div>;})}</div> : details && <div className="owner-object-card">
        <button className="owner-card-close" onClick={()=>setSelected(null)} aria-label="Закрыть">×</button>
        <small>ЛИЧНЫЕ ВЕЩИ · ПРЕЖНИЙ ВЛАДЕЛЕЦ</small>
        <b>{details.title}</b><p>{details.text}</p>
        <button className="primary" disabled={details.done} onClick={()=>inspect(selected!)}>{details.done?'УЖЕ ИЗУЧЕНО':details.action}</button>
      </div>}
      <div className="owner-scene-label">PRIVATE · STAFF ONLY</div>
    </div>
    <div className="owner-progress">
      <div><small>НАЙДЕНО В КОМНАТЕ</small><b>{[hasLedger,hasPhoto,hasLetter].filter(Boolean).length} / 3</b></div>
      <p>{hasLetter?'Записка оставляет больше вопросов, чем ответов. Номер 08 теперь невозможно считать обычной комнатой.':drawerOpen?'Обе находки будто связаны с одним и тем же номером. Нижний ящик больше не заперт.':hasLedger||hasPhoto?'Что-то в этой комнате не даёт покоя. Стоит осмотреть остальные вещи.':'Здесь почти ничего не меняли со времён прежнего хозяина. Пыль лежит ровным слоем, кроме нескольких предметов.'}</p>
    </div>
    <div className="scene-portals"><button className="scene-portal portal-left" onClick={()=>onNavigate('desk')}><DoorOpen size={15}/><span>РЕСЕПШЕН</span><ArrowUpRight size={12}/></button><button className="scene-portal portal-right" onClick={()=>onNavigate('rooms')}><DoorOpen size={15}/><span>ГОСТЕВОЙ КОРИДОР</span><ArrowUpRight size={12}/></button></div>
  </section>;
}

function ScenePortals({ exits, onNavigate }: { exits: { id: string; label: string; side: 'left'|'right' }[]; onNavigate: (target: string) => void }) {
  return <div className="scene-portals" aria-label="Двери и проходы">{exits.map(exit=><button key={exit.id} className={`scene-portal portal-${exit.side}`} onClick={()=>onNavigate(exit.id)}><DoorOpen size={15}/><span>{exit.label}</span><ArrowUpRight size={12}/></button>)}</div>;
}

function WorldExits({ screen, onNavigate }: { screen: string; onNavigate: (target: string) => void }) {
  const routes: Record<string, { id: string; label: string; direction: 'left'|'right'|'forward' }[]> = {
    desk: [
      { id:'rooms', label:'ГОСТЕВОЙ КОРИДОР', direction:'left' },
      { id:'parking', label:'ВЫХОД · ПАРКОВКА', direction:'right' },
      { id:'cameras', label:'КОМНАТА НАБЛЮДЕНИЯ', direction:'forward' }
    ],
    rooms: [
      { id:'desk', label:'РЕСЕПШЕН', direction:'left' },
      { id:'laundry', label:'ПРАЧЕЧНАЯ', direction:'forward' },
      { id:'parking', label:'НАРУЖУ · ПАРКОВКА', direction:'right' }
    ],
    'guest-room': [{ id:'rooms', label:'ВЫЙТИ В КОРИДОР', direction:'left' }],
    laundry: [{ id:'rooms', label:'ГОСТЕВОЙ КОРИДОР', direction:'left' }, { id:'desk', label:'РЕСЕПШЕН', direction:'right' }],
    parking: [{ id:'desk', label:'ВОЙТИ В МОТЕЛЬ', direction:'left' }],
    'owner-room': [{ id:'desk', label:'РЕСЕПШЕН', direction:'left' }, { id:'rooms', label:'ГОСТЕВОЙ КОРИДОР', direction:'right' }],
    cameras: [
      { id:'desk', label:'К РЕСЕПШЕНУ', direction:'left' },
      { id:'parking', label:'КАМЕРА · ПАРКОВКА', direction:'right' }
    ],
    phone: [{ id:'desk', label:'ВЕРНУТЬСЯ К СТОЙКЕ', direction:'left' }],
    journal: [{ id:'desk', label:'ЗАКРЫТЬ КНИГУ', direction:'left' }],
    plan: [{ id:'desk', label:'НАЗАД К РЕСЕПШЕНУ', direction:'left' }],
    'room-08': [{ id:'rooms', label:'ВЕРНУТЬСЯ В КОРИДОР', direction:'left' }]
  };
  const exits = routes[screen] ?? [];
  if (!exits.length) return null;
  return <div className="world-exits" aria-label="Переходы между помещениями">
    <span className="world-exits-label">ПРОХОДЫ · ROUTE 9</span>
    <div>{exits.map(exit => <button key={exit.id} className={`world-exit exit-${exit.direction}`} onClick={() => onNavigate(exit.id)}>
      {exit.direction === 'left' ? <ArrowLeft size={15}/> : exit.direction === 'right' ? <ArrowRight size={15}/> : <ArrowUpRight size={15}/>}
      <span>{exit.label}</span><i>↗</i>
    </button>)}</div>
  </div>;
}

export default function App() {
  const [game, setGame] = useState<GameState>(() => loadGame(localStorage.getItem(STORAGE_KEY), localStorage.getItem('the-motel-save-v03')));
  const [hasExistingSave] = useState(() => Boolean(localStorage.getItem(STORAGE_KEY) || localStorage.getItem('the-motel-save-v03')));
  const [startView, setStartView] = useState<'title' | 'intro' | null>('title');
  const [introPage, setIntroPage] = useState(0);
  const [confirmNewGame, setConfirmNewGame] = useState(false);
  const [dismissedTutorials, setDismissedTutorials] = useState<string[]>([]);
  const [screen, setScreen] = useState('desk');
  const [selectedRoom, setSelectedRoom] = useState('04');
  const [modal, setModal] = useState<'guest'|'phone'|'event'|'saves'|'dawn-report'|null>(null);
  const [notice, setNotice] = useState('');
  const [selectedInventoryId, setSelectedInventoryId] = useState<string | null>(null);
  const [saveSlots, setSaveSlots] = useState<Array<{ savedAt: string; state: GameState } | null>>(() => [1, 2, 3].map(slot => {
    try {
      const raw = localStorage.getItem('the-motel-manual-save-' + slot);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { savedAt?: string; state?: unknown };
      if (typeof parsed.savedAt !== 'string' || !parsed.state || typeof parsed.state !== 'object') return null;
      return { savedAt: parsed.savedAt, state: loadGame(JSON.stringify(parsed.state)) };
    } catch { return null; }
  }));
  const startNewGame = () => {
    setGame(createInitialState());
    setScreen('desk');
    setSelectedRoom('04');
    setModal(null);
    setNotice('');
    setSelectedInventoryId(null);
    setIntroPage(0);
    setConfirmNewGame(false);
    setStartView('intro');
  };
  const continueGame = () => {
    setStartView(null);
    setConfirmNewGame(false);
  };
  const advanceIntro = () => {
    if (introPage < 2) setIntroPage(page => page + 1);
    else {
      localStorage.setItem('the-motel-intro-seen-v1', '1');
      setStartView(null);
    }
  };
  const selectedInventoryItem = game.inventory.find(item => item.id === selectedInventoryId && !item.usedAt) ?? null;
  const time = game.night ? formatNightTime(game.nightMinute) : formatNightTime(game.shiftMinute);
  const shiftForecast = getShiftForecast(game);
  const lastShiftReport = getLastShiftReport(game);
  const activeNightEvent = getActiveNightEvent(game);
  const financeDays = [...new Set(game.finance.map(entry => entry.day))].slice(0, 7).map(day => {
    const entries = game.finance.filter(entry => entry.day === day);
    const income = entries.reduce((sum, entry) => sum + Math.max(0, entry.amount), 0);
    const expenses = entries.reduce((sum, entry) => sum + Math.max(0, -entry.amount), 0);
    return { day, entries, income, expenses, net: income - expenses };
  });
  const log = (text: string, kind: Entry['kind'] = 'normal') => setGame(g => appendJournal(g, text, kind));
  // Ordinary work takes a little time during the night; scheduled incidents can interrupt it.
  const timed = (state: GameState, minutes = 5) => state.night ? advanceNightTime(state, minutes).state : advanceDayTime(state, minutes);
  const closeModal = () => { if (modal === 'event' && game.activeEvent === 'phone-whisper') { setNotice('Сначала реши, отвечать на звонок или нет.'); return; } if (modal === 'event') { setGame(g => resolveNightEvent(g)); if (game.activeEvent === 'resident-corridor') setScreen('rooms'); } setModal(null); };

  useEffect(() => {
    const telegram = (window as Window & { Telegram?: { WebApp?: {
      ready?: () => void;
      expand?: () => void;
      disableVerticalSwipes?: () => void;
      setHeaderColor?: (color: string) => void;
      setBackgroundColor?: (color: string) => void;
    } } }).Telegram?.WebApp;
    telegram?.ready?.();
    telegram?.expand?.();
    telegram?.disableVerticalSwipes?.();
    telegram?.setHeaderColor?.('#10110f');
    telegram?.setBackgroundColor?.('#10110f');
    document.documentElement.classList.add('motel-game-mode');
  }, []);

  // Diegetic scene transitions and light haptic feedback in Telegram.
  useEffect(() => {
    const shell = document.querySelector('.shell');
    shell?.classList.remove('scene-entering');
    void shell?.getBoundingClientRect();
    shell?.classList.add('scene-entering');
    const transitionEnd = window.setTimeout(() => shell?.classList.remove('scene-entering'), 520);
    return () => window.clearTimeout(transitionEnd);
  }, [screen]);

  useEffect(() => {
    const telegram = (window as Window & { Telegram?: { WebApp?: {
      HapticFeedback?: { impactOccurred?: (style: 'light' | 'medium' | 'heavy') => void };
    } } }).Telegram?.WebApp;
    const onGameTap = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest('button, [role="button"], .corridor-door, .hotspot, .scene-portal, [data-hotspot]')) return;
      telegram?.HapticFeedback?.impactOccurred?.('light');
    };
    document.addEventListener('click', onGameTap, true);
    return () => document.removeEventListener('click', onGameTap, true);
  }, []);

  useEffect(() => { localStorage.setItem(STORAGE_KEY, serializeGame(game)); }, [game]);
  useEffect(() => { if (game.activeEvent) setModal('event'); }, [game.activeEvent]);

  const recordEvidence = (evidence: Evidence) => {
    setGame(g => {
      if (g.evidence.some(item => item.id === evidence.id)) return g;
      const next = timed(discoverEvidence(g, evidence), 5);
      return appendJournal(next, 'Найдена улика: ' + evidence.title + ' (' + evidence.location + ').', 'warning');
    });
    setNotice('Новая улика добавлена в книгу расследования.');
  };
  const takeItem = (item: Omit<InventoryItem, 'usedAt'>) => {
    setGame(g => takeInventoryItem(g, item)); setSelectedInventoryId(item.id);
    setNotice('Предмет добавлен в инвентарь. Теперь выбери объект, к которому хочешь его применить.');
  };
  const applyItem = (itemId: string, targetId: string, targetLabel: string) => {
    const item = game.inventory.find(entry => entry.id === itemId);
    if (!item || item.usedAt) return;
    if (!canUseInventoryItem(game, itemId, targetId)) {
      setNotice('Этот предмет здесь бесполезен. Попробуй применить его к другому объекту.');
      return;
    }
    setGame(g => {
      const used = useInventoryItem(g, itemId, targetId, targetLabel);
      const next = appendJournal(used, 'Использован предмет «' + item.title + '»: ' + targetLabel + '.', 'warning');
      return itemId === 'dry-cigarette'
        ? appendJournal(next, 'В пепельнице автомобиля найден такой же окурок. Улика добавлена в дело.', 'warning')
        : next;
    });
    setSelectedInventoryId(null);
    if (itemId === 'room-08-key' && targetId === 'room-08-door') {
      setScreen('room-08');
      setNotice('Ключ повернулся. Ты вошёл в номер 08.');
      return;
    }
    setNotice(itemId === 'dry-cigarette' ? 'Совпадение найдено. Новая улика добавлена в дело.' : 'Ты оставил карточку рядом с телефоном, чтобы не забыть предупреждение.');
  };
  const save = () => setModal('saves');
  const saveToSlot = (slot: number) => {
    const record = { savedAt: new Date().toISOString(), state: game };
    localStorage.setItem('the-motel-manual-save-' + slot, JSON.stringify(record));
    setSaveSlots(current => current.map((entry, index) => index === slot - 1 ? record : entry));
    setNotice('Сохранение записано в слот ' + String(slot).padStart(2, '0') + '.');
  };
  const loadFromSlot = (slot: number) => {
    const record = saveSlots[slot - 1];
    if (!record) return;
    setGame(loadGame(JSON.stringify(record.state)));
    setModal(null);
    setNotice('Загружено сохранение из слота ' + String(slot).padStart(2, '0') + '.');
  };
  const inspect = () => {
    if (!game.guest) return;
    setGame(g => timed(inspectGuest(g), 5));
    setNotice('Ты заметил деталь, которую стоит сохранить в деле.');
  };
  const checkDocs = () => {
    const guest = game.guest;
    if (!guest) return;
    setGame(g => timed(verifyGuestDocuments(g), 5));
    log('Проверены документы: ' + guest.document, guest.suspicious ? 'warning' : 'good');
    setNotice(guest.suspicious ? 'Документ не подтверждает личность. Решение остаётся за тобой.' : 'Документы выглядят подлинными.');
  };
  const askAboutObservation = () => {
    const result = questionGuestAboutObservation(game);
    if (result.error) { setNotice(result.error); return; }
    setGame(g => timed(result.state, 5));
    setNotice(result.response);
  };
  const pressContradiction = () => {
    const result = pressGuestContradiction(game);
    if (result.error) { setNotice(result.error); return; }
    setGame(g => timed(result.state, 5));
    setNotice(result.response);
  };
  const confront = () => {
    if (!game.guest || !game.docs || game.guest.id !== 'bell' || game.flags.includes('guest-bell-exposed')) return;
    setGame(g => confrontGuestLie(g));
    setNotice('Несоответствие зафиксировано в деле. Белл больше не выглядит дружелюбным.');
  };
  const respondToRequest = (decision: 'fulfill' | 'decline') => {
    const guest = game.guest;
    const request = guest ? getGuestRequest(guest) : null;
    const result = resolveGuestRequest(game, decision);
    if (result.error) { setNotice(result.error); return; }
    setGame(timed(result.state, 5));
    setNotice(decision === 'fulfill'
      ? 'Просьба выполнена. Доверие гостя выросло.' + (request?.cost ? ' Расходы: $' + request.cost + '.' : '')
      : 'Ты отказал. Гость это запомнит.');
  };
  const accept = () => {
    const guest = game.guest;
    const result = resolveGuest(game, 'accept');
    if (result.error) { setNotice(result.error); return; }
    setGame(result.state);
    if (guest) log(guest.name + ' получил ключ от номера ' + guest.room + '. Оплата: $' + guest.price + '.', guest.suspicious ? 'warning' : 'good');
    setModal(null);
  };
  const refuse = () => {
    const guest = game.guest;
    const result = resolveGuest(game, 'refuse');
    if (result.error) { setNotice(result.error); return; }
    setGame(result.state);
    if (guest) log('Вы отказали ' + guest.name + ' в заселении.', guest.suspicious ? 'good' : 'warning');
    setModal(null);
  };
  const nextShift = () => {
    if (game.night && (game.nightMinute < 29 * 60 + 59 || game.activeEvent)) return;
    setGame(g => advanceShift(g));
    if (!game.night) {
      log('Наступила ночь. Вы закрыли входную дверь и включили мониторы.');
      setScreen('cameras');
    } else {
      log('Смена закончилась. Утренний свет медленно заполнил парковку. Гости покинули номера — пора убрать комнаты.', 'good');
      setScreen('desk');
      setModal('dawn-report');
    }
  };
  const triggerEvent = () => {
    const result = advanceNightTime(game, 20);
    setGame(result.state);
    if (result.event) setModal('event');
    else setNotice('На записи ничего необычного. Время: ' + formatNightTime(result.state.nightMinute) + '.');
  };
  const handleRoom = (id: string, status: string) => {
    if (status !== 'dirty') return;
    if (game.cleanLaundry < 1) {
      setNotice('Нет чистого белья. Сначала зайди в прачечную и запусти стирку.');
      return;
    }
    if (game.money < 6) {
      setNotice('Недостаточно денег на уборку. Нужно $6, сейчас у мотеля $' + game.money + '.');
      return;
    }
    setGame(g => timed(cleanRoom(g, id), ROOM_CLEANING_MINUTES));
    setNotice('Номер ' + id + ' убран за ' + ROOM_CLEANING_MINUTES + ' минут. Использован один комплект чистого белья и $6.');
    log('Проведена уборка номера ' + id + '. Работа заняла ' + ROOM_CLEANING_MINUTES + ' минут. Использован комплект белья. Расходы: $6.', 'good');
  };
  const handleRepairMaintenance = (system: MaintenanceSystem, mode: 'temporary' | 'full') => {
    const result = repairMaintenance(game, system, mode);
    if (result.error) { setNotice(result.error); return; }
    const workMinutes = mode === 'temporary' ? MAINTENANCE_PATCH_MINUTES : MAINTENANCE_REPAIR_MINUTES;
    setGame(timed(result.state, workMinutes));
    const labels: Record<MaintenanceSystem,string> = { heating:'отопление', plumbing:'водопровод', electrical:'электрику' };
    setNotice((mode === 'temporary' ? 'Временная починка завершена: ' : 'Полный ремонт завершён: ') + labels[system] + '. Состояние улучшено на ' + (mode === 'temporary' ? '15' : '45') + '%. Работа заняла ' + workMinutes + ' минут.');
  };
  const handleWashLaundry = () => {
    const result = washLaundry(game);
    if (result.error) { setNotice(result.error); return; }
    setGame(timed(result.state, LAUNDRY_WASH_MINUTES));
    setNotice('Цикл стирки завершён. Чистое бельё готово для уборки номера.');
  };
  const activeGuestRequest = game.guest ? getGuestRequest(game.guest) : null;
  const enterRoom = (roomId: string) => {
    if (!Object.prototype.hasOwnProperty.call(game.rooms, roomId)) return;
    if (roomId === '08') {
      if (!game.flags.includes('room-08-unlocked')) {
        setNotice('Номер 08 закрыт. Нужен латунный ключ без бирки.');
        return;
      }
      setSelectedRoom(roomId);
      setScreen('room-08');
      setGame(current => timed(current, 5));
      setNotice('Ты вошёл в закрытый номер 08. Дверь осталась открытой, но коридора за ней больше не видно.');
      return;
    }
    setSelectedRoom(roomId);
    setScreen('guest-room');
    setGame(current => timed(current, 5));
    setNotice('Ты вошёл в номер ' + roomId + '. Осмотрись и проверь, всё ли здесь в порядке.');
  };
  const handleRoomDoor = (roomId: string) => {
    const result = checkResidentRoomDoor(game, roomId);
    if (result.error) { setNotice(result.error); return; }
    setGame(timed(result.state, 5));
    setNotice('Ты проверил дверь. Что-то снаружи ответило на прикосновение.');
  };
  const handleRoomLight = (roomId: string) => {
    if (!game.night) { setNotice('Выключатель пока ничего не меняет при дневном свете.'); return; }
    setGame(g => timed(toggleRoomLight(g, roomId), 5));
    setNotice(isRoomLightOn(game, roomId) ? 'Свет погас. Из темноты доносится тихий звук.' : 'Свет снова загорелся.');
  };
  const handleResidentEncounter = (roomId: string, decision: 'approach' | 'wait') => {
    const result = resolveResidentCorridorEncounter(game, roomId, decision);
    if (result.error) { setNotice(result.error); return; }
    setGame(result.state);
    setNotice(decision === 'approach' ? 'Ты окликнул силуэт. Встреча записана в журнал.' : 'Ты не стал приближаться. Силуэт исчез в темноте.');
  };

  const handleRoom08Inspection = () => {
    const result = inspectRoom08(game);
    if (result.error) { setNotice(result.error); return; }
    if (!result.discovered) { setNotice('Ты уже осматривал дверь номера 08.'); return; }
    setGame(result.state);
    setNotice('Что-то ответило из-за двери. Улика добавлена в дело.');
  };
  const handleResidentDecision = (roomId: string, decision: 'ask' | 'leave') => {
    const result = resolveResidentConversation(game, roomId, decision);
    if (result.error) { setNotice(result.error); return; }
    setGame(timed(result.state, 5));
    setNotice(decision === 'ask' ? 'Ты уделил постояльцу время. Доверие немного выросло.' : 'Ты решил не беспокоить постояльца.');
  };
  const resolveServiceIssue = (roomId: string) => {
    const result = resolveRoomServiceIssue(game, roomId);
    if (result.error) { setNotice(result.error); return; }
    setGame(timed(result.state, 10));
    const issue = game.serviceIssues.find(item => item.roomId === roomId && item.status === 'pending');
    setNotice(issue ? 'Проблема в номере ' + roomId + ' устранена. Постоялец это оценит.' : 'Проблема устранена.');
  };
  const activeMaintenanceWarnings = getMaintenanceWarnings(game.maintenance);
  const coldScene = activeMaintenanceWarnings.includes('heating') && ['rooms', 'guest-room'].includes(screen);
  const leakScene = activeMaintenanceWarnings.includes('plumbing') && ['laundry', 'guest-room'].includes(screen);
  const powerScene = activeMaintenanceWarnings.includes('electrical') && ['desk', 'rooms', 'guest-room', 'laundry', 'cameras'].includes(screen);
  const maintenanceLabels = [coldScene ? 'ОТОПЛЕНИЕ НЕ СПРАВЛЯЕТСЯ' : '', leakScene ? 'ПРОТЕЧКА · ВОДА НА ПОЛУ' : '', powerScene ? 'ПЕРЕБОИ ЭЛЕКТРИЧЕСТВА' : ''].filter(Boolean);
  const locationTitles: Record<string,string> = {
    desk:'Ресепшен', rooms:'Гостевой коридор', 'guest-room':'Номер '+selectedRoom,
    parking:'Парковка', laundry:'Прачечная', 'owner-room':'Комната владельца', cameras:'Комната наблюдения', phone:'Телефон', journal:'Книга регистрации'
  };


  let tutorialHint: { id: string; title: string; body: string; action: string } | null = null;
  if (game.day === 1 && !game.night && game.guestIndex === 0 && game.guest) {
    if (modal === 'guest' && !game.docs) {
      tutorialHint = { id: 'first-docs', title: 'Сначала проверь документы', body: 'Сверь фотографию и данные гостя с тем, что он рассказал. Нажми «Проверить» в карточке документа.', action: 'ПОНЯТНО' };
    } else if (modal === 'guest' && game.docs && !game.inspected) {
      tutorialHint = { id: 'first-inspect', title: 'Присмотрись к гостю', body: 'Осмотр помогает заметить детали, которые не совпадают с его словами. Это может пригодиться перед решением.', action: 'ПОНЯТНО' };
    } else if (modal === 'guest' && game.docs && game.inspected) {
      tutorialHint = { id: 'first-decision', title: 'Решение за тобой', body: 'Можешь заселить гостя или отказать. Свободный номер, деньги и последствия решения останутся частью этой смены.', action: 'ПОНЯТНО' };
    } else if (screen === 'desk') {
      tutorialHint = { id: 'first-arrival', title: 'Первый постоялец', body: 'Гость ждёт у стойки. Нажми прямо на человека, чтобы начать разговор и оформить заселение.', action: 'ПОНЯТНО' };
    }
  } else if (screen === 'owner-room' && !game.evidence.some(item => item.id === 'owner-ledger-fragment') && !game.evidence.some(item => item.id === 'owner-family-photo')) {
    tutorialHint = { id: 'owner-room-first-look', title: 'Вещи прежнего владельца', body: 'Осмотри личный журнал и фотографию. В этой комнате остались следы того, что происходило до твоего приезда.', action: 'ПОНЯТНО' };
  } else if (screen === 'owner-room' && game.evidence.some(item => item.id === 'owner-ledger-fragment') !== game.evidence.some(item => item.id === 'owner-family-photo')) {
    tutorialHint = { id: 'owner-room-second-look', title: 'Две находки связаны', body: 'Одна из вещей уже многое объяснила, но вторая может подсказать, почему прежний хозяин так боялся номера 08.', action: 'ПОНЯТНО' };
  } else if (screen === 'owner-room' && game.evidence.some(item => item.id === 'owner-ledger-fragment') && game.evidence.some(item => item.id === 'owner-family-photo') && !game.evidence.some(item => item.id === 'owner-letter-sealed')) {
    tutorialHint = { id: 'owner-room-drawer', title: 'Нижний ящик разблокирован', body: 'Теперь можно открыть нижний ящик стола. Похоже, прежний владелец оставил там последнее предупреждение.', action: 'ПОНЯТНО' };
  } else if (game.day === 1 && game.night && screen === 'cameras' && !game.activeEvent && !game.flags.includes('camera-viewed-parking')) {
    tutorialHint = { id: 'first-night-parking', title: 'Проверь парковку', body: 'Выбери камеру PARKING и нажми «Осмотреть кадр». Осмотр фиксирует увиденное в журнале наблюдения.', action: 'ПОНЯТНО' };
  } else if (game.day === 1 && game.night && screen === 'cameras' && !game.activeEvent && game.flags.includes('camera-viewed-parking') && !game.flags.includes('camera-viewed-hall')) {
    tutorialHint = { id: 'first-night-hall', title: 'Не забывай про коридор', body: 'Переключи монитор на HALLWAY. Иногда важнее не то, что попало в кадр, а то, чего там быть не должно.', action: 'ПОНЯТНО' };
  } else if (game.day === 1 && game.night && screen === 'cameras' && !game.activeEvent && ['parking','hall','laundry','stairs'].every(camera => game.flags.includes('camera-viewed-' + camera))) {
    tutorialHint = { id: 'first-night-scan', title: 'Ночь идёт своим чередом', body: 'Кнопка «Сканировать» продвигает время на 20 минут. События могут прервать наблюдение — тогда сначала придётся принять решение.', action: 'ПОНЯТНО' };
  } else if (game.day === 1 && !game.night && game.guestIndex === 1 && screen === 'desk') {
    tutorialHint = { id: 'first-register', title: 'Записи остаются в книге', body: 'Первый гость уже получил ответ. Нажми на книгу регистрации на стойке, чтобы посмотреть журнал смены и принятые решения.', action: 'ОТКРЫТЬ ПОЗЖЕ' };
  } else if (game.day === 1 && !game.night && !game.guest && game.guestIndex >= 6) {
    tutorialHint = { id: 'first-night', title: 'Вечерняя смена завершена', body: 'Когда будешь готов, нажми «Закончить день». Начнётся ночь: камеры, телефон и события мотеля станут особенно важны.', action: 'ПОНЯТНО' };
  }
  if (tutorialHint && dismissedTutorials.includes(tutorialHint.id)) tutorialHint = null;

  return <main className="shell">
    {startView === 'title' && <section className="start-overlay" role="dialog" aria-modal="true" aria-label="THE MOTEL — главное меню">
      <div className="start-grain" aria-hidden="true"/>
      <div className="start-content">
        <div className="start-emblem">M</div>
        <small className="start-kicker">ROUTE 9 · PENNSYLVANIA · 1989</small>
        <h1>THE MOTEL</h1>
        <p className="start-subtitle">Некоторые места не отпускают своих постояльцев.</p>
        <div className="start-rule"><span/></div>
        {hasExistingSave
          ? <div className="start-actions">
              <button className="start-primary" onClick={continueGame}>Продолжить <ArrowRight size={16}/></button>
              {!confirmNewGame
                ? <button className="start-secondary" onClick={() => setConfirmNewGame(true)}>Новая игра</button>
                : <div className="start-confirm"><p>Начать заново? Текущее автосохранение будет заменено. Ручные слоты останутся нетронутыми.</p><div><button onClick={() => setConfirmNewGame(false)}>Отмена</button><button className="start-danger" onClick={startNewGame}>Начать заново</button></div></div>}
            </div>
          : <button className="start-primary start-single" onClick={startNewGame}>Начать игру <ArrowRight size={16}/></button>}
      </div>
      <div className="start-bottom"><span>AN INDEPENDENT HORROR STORY</span><span>НАЖМИ, ЧТОБЫ НАЧАТЬ</span></div>
    </section>}
    {startView === 'intro' && <section className="start-overlay intro-overlay" role="dialog" aria-modal="true" aria-label="Вступление THE MOTEL">
      <div className="start-grain" aria-hidden="true"/>
      <div className="intro-top"><span>THE MOTEL</span><span>1989</span></div>
      <div className="intro-content">
        <div className="intro-progress">{[0,1,2].map(page => <i key={page} className={page <= introPage ? 'active' : ''}/>)}</div>
        <small className="start-kicker">{['ТРАССА 9 · ПЕНСИЛЬВАНИЯ','НАСЛЕДСТВО','ПЕРВАЯ СМЕНА'][introPage]}</small>
        <h2>{['Дождь не прекращается.','Ключи от чужой жизни.','Сегодня ты здесь один.'][introPage]}</h2>
        <p>{[
          '1989 год. В нескольких милях от небольшого городка стоит семейный мотель у старой трассы. Днём сюда заезжают дальнобойщики и случайные путешественники. Ночью дорога почти пустеет.',
          'Несколько недель назад прежний владелец умер, и мотель перешёл к тебе по наследству. Бумаги оформили быстро. Объяснений почти не было. В кабинете остались его вещи, а в книге регистрации — записи, которые никто не стал забирать.',
          'Это твоя первая вечерняя смена. На стойке лежит книга учёта, рядом — связка ключей и старый телефон. За окнами темнеет. Ты ещё не успел привыкнуть к тишине, когда у въезда останавливается первая машина.'
        ][introPage]}</p>
      </div>
      <div className="intro-footer"><span>0{introPage + 1} / 03</span><button className="start-primary" onClick={advanceIntro}>{introPage === 2 ? 'Войти в мотель' : 'Далее'} <ArrowRight size={16}/></button></div>
    </section>}
    <header className="topbar game-hud"><div className="brand"><span className="mark">M</span><div><b>THE MOTEL</b><small>ROUTE 9 · PENNSYLVANIA</small></div></div><div className="topbar-tools"><AmbientAudio night={game.night} phoneRinging={game.activeEvent === 'phone-whisper'} cameraInterference={screen === 'cameras' && game.night && ((game.nightMinute >= 23 * 60 + 50 && game.nightMinute < 23 * 60 + 55) || (game.nightMinute >= 24 * 60 + 40 && game.nightMinute < 25 * 60) || (game.nightMinute >= 27 * 60 + 40 && game.nightMinute < 27 * 60 + 50))}/><div className="status"><span><Wallet size={14}/> ${game.money}</span><span>{time}</span></div><button className="icon top-save" onClick={save} aria-label="Сохранить"><Save size={17}/></button></div></header>
    <section className="content"><div className="heading" aria-hidden="true"><div><small>{game.night ? 'НОЧНАЯ СМЕНА' : 'СЕМЕЙНЫЙ МОТЕЛЬ · СМЕНА'}</small><h1>{locationTitles[screen] ?? 'THE MOTEL'}</h1></div></div>
      {maintenanceLabels.length > 0 && <div className={'maintenance-effects'+(coldScene?' cold':'')+(leakScene?' leaking':'')+(powerScene?' failing-power':'')} aria-hidden="true"><span>{maintenanceLabels.join(' · ')}</span></div>}
      {screen === 'desk' && <><LobbyScene time={time} night={game.night} hasGuest={!!game.guest} guestId={game.guest?.id ?? null} guestMood={game.guest?.id === 'bell' && game.flags.includes('guest-bell-exposed') ? 'guarded' : game.guest && (game.inspected || game.docs) ? 'wary' : 'neutral'} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onGuest={() => game.guest ? setModal('guest') : setNotice('У стойки никого нет. В мотеле тихо.')} onPhone={() => { setScreen('phone'); setModal(null); }} onBook={() => setScreen('journal')}/><div className="scene-caption"><span className="live-dot"/>{game.guest ? 'ГОСТЬ ОЖИДАЕТ У СТОЙКИ · НАЖМИ, ЧТОБЫ ПОГОВОРИТЬ' : 'МОТЕЛЬ · НИКОГО У СТОЙКИ'}</div></>}
      {screen === 'rooms' && <CorridorScene game={game} onEnter={enterRoom} onEncounter={handleResidentEncounter} onInspectRoom08={handleRoom08Inspection} selectedItem={selectedInventoryItem} onUseItem={applyItem} onNavigate={(target)=>{setScreen(target);setNotice('');}}/>}
      {screen === 'guest-room' && <GuestRoomScene game={game} roomId={selectedRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}} onClean={()=>{handleRoom(selectedRoom,'dirty');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem} serviceIssue={getRoomServiceIssue(game, selectedRoom)} onResolveServiceIssue={()=>resolveServiceIssue(selectedRoom)} onResidentDecision={(decision)=>handleResidentDecision(selectedRoom,decision)} onToggleLight={()=>handleRoomLight(selectedRoom)} onCheckDoor={()=>handleRoomDoor(selectedRoom)}/>}
       {screen === 'room-08' && <Room08Scene game={game} onNotice={setNotice} onEvidence={recordEvidence} onNavigate={(target)=>{setScreen(target);setNotice('');}}/>}
      {screen === 'owner-room' && <OwnerRoomScene game={game} onEvidence={recordEvidence} onNotice={setNotice} onRepair={handleRepairMaintenance} onNavigate={(target)=>{setScreen(target);setNotice('');}}/>}
       {screen === 'laundry' && <LaundryRoom game={game} onWash={handleWashLaundry} onNavigate={(target)=>{setScreen(target);setNotice('');}}/>}
      {screen === 'parking' && <ParkingScene game={game} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {['rooms','guest-room','parking','room-08'].includes(screen) && <div className="inventory-overlay"><div className="inventory-label"><span>ИНВЕНТАРЬ</span><small>{game.inventory.filter(item=>!item.usedAt).length} ПРЕДМ.</small></div><div className="inventory-slots">{game.inventory.length === 0 ? <span className="inventory-empty">Пока пусто</span> : game.inventory.map(item=><button key={item.id} className={'inventory-item'+(item.usedAt?' used':'')+(selectedInventoryId===item.id?' active':'')} disabled={!!item.usedAt} onClick={()=>setSelectedInventoryId(selectedInventoryId===item.id?null:item.id)}><b>{item.title}</b><small>{item.usedAt?'ИСПОЛЬЗОВАНО':selectedInventoryId===item.id?'ВЫБРАНО':'ВЫБРАТЬ'}</small></button>)}</div>{selectedInventoryItem && <p className="inventory-hint">{selectedInventoryItem.detail} Коснись объекта и выбери «Применить».</p>}</div>}
       {screen === 'cameras' && <CameraRoom game={game} time={time} onAdvance={triggerEvent} onNotice={setNotice} onInspect={(cameraId)=>setGame(g=>inspectCamera(g,cameraId))} onRecord={()=>setGame(g=>recordCameraFigure(g))} onRecordMovement={()=>setGame(g=>{const room=g.flags.find(flag=>flag.startsWith('resident-movement-room-'))?.slice('resident-movement-room-'.length);return room?recordResidentMovement(g,room):g;})} onRecordCorridor={()=>setGame(g=>{const room=getResidentCorridorRoom(g);return room?recordResidentCorridorMovement(g,room):g;})}/>}
      {screen === 'phone' && <section className="phone-room"><div className="phone-heading"><small>МЕЖДУГОРОДНЯЯ ЛИНИЯ · 01</small><span className={game.activeEvent === 'phone-whisper' ? 'phone-led ringing' : 'phone-led'}>{game.activeEvent === 'phone-whisper' ? 'INCOMING' : 'STANDBY'}</span></div><div className="phone-table"><div className="phone-shadow"/><div className="phone-handset"><i/><b/><i/></div><div className="phone-base"><div className="phone-speaker"/><div className="phone-dial"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>*</span><span>0</span><span>#</span></div><div className="phone-label">BELL SYSTEM · 1989</div></div></div><div className="phone-status"><b>{game.activeEvent === 'phone-whisper' ? 'ЛИНИЯ ЗАНЯТА' : 'НЕТ ВХОДЯЩИХ ЗВОНКОВ'}</b><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит, хотя никто не набирал номер. Трубка слегка дрожит на рычаге.' : 'В трубке слышен ровный гудок. На корпусе пожелтела наклейка с номером мотеля.'}</p><button className="primary wide" onClick={() => setNotice(game.activeEvent === 'phone-whisper' ? 'Звонок ещё не закончился. Решение нужно принять в появившемся окне.' : 'Гудок обрывается. На линии никого нет.')}>Проверить линию</button></div><p className="phone-footnote">НЕ ОСТАВЛЯЙ ТРУБКУ СНЯТОЙ НА НОЧЬ.</p></section>}
      {screen === 'journal' && <div className="journal-screen">{!game.night && <section className="shift-forecast"><div className="forecast-heading"><span>ВЕЧЕРНИЙ ОТЧЁТ · ROUTE 9</span><b>ДЕНЬ ${game.day}</b></div><div className="forecast-balance"><small>ПРОГНОЗ БАЛАНСА К УТРУ</small><strong className={shiftForecast.projectedBalance<0?'negative':''}>${shiftForecast.projectedBalance}</strong><span>если больше не принимать гостей и не совершать расходов</span></div><div className="forecast-grid"><div><small>ПОЛУЧЕНО ЗА СМЕНУ</small><b>+${shiftForecast.incomeToday}</b></div><div><small>УЖЕ ПОТРАЧЕНО</small><b>−${shiftForecast.expensesToday}</b></div><div><small>СОДЕРЖАНИЕ НОЧЬЮ</small><b>−${shiftForecast.projectedNightCost}</b></div><div><small>ЗАНЯТО НОМЕРОВ</small><b>${shiftForecast.occupiedRooms} / 8</b></div></div>{shiftForecast.potentialGuestPrice !== null && <div className="forecast-offer"><div><small>ПРЕДЛОЖЕНИЕ У СТОЙКИ · НЕ ПОЛУЧЕННЫЙ ДОХОД</small><b>+${shiftForecast.potentialGuestPrice} за ночь</b><span>Прогноз после заселения: <strong>${shiftForecast.projectedBalanceIfAccepted}</strong></span></div><p>Заселение добавит $4 к расходам на ночь. Возможные происшествия и дополнительные траты не включены.</p></div>}{shiftForecast.projectedBalance<0 && <p className="forecast-warning">ВНИМАНИЕ: при текущем положении дел мотель уйдёт в минус к утру.</p>}<div className="forecast-stock"><span>СВОБОДНЫЕ НОМЕРА <b>${shiftForecast.freeRooms}</b></span><span>ТРЕБУЮТ УБОРКИ <b>${shiftForecast.dirtyRooms}</b></span><span>ЧИСТОЕ БЕЛЬЁ <b>${shiftForecast.cleanLaundry}</b></span><span>ГРЯЗНОЕ БЕЛЬЁ <b>${shiftForecast.dirtyLaundry}</b></span></div>{shiftForecast.dirtyRooms>shiftForecast.cleanLaundry && <p className="forecast-warning">Не хватает ${shiftForecast.dirtyRooms-shiftForecast.cleanLaundry} комплектов чистого белья, чтобы подготовить все грязные номера.</p>}</section>}{financeDays.length > 0 && <section className="finance-file"><div className="finance-heading"><span>ROUTE 9 · КАССОВАЯ КНИГА</span><b>ТЕКУЩИЙ БАЛАНС · ${game.money}</b></div>{financeDays.map(day => <article className="finance-day" key={day.day}><header><strong>ДЕНЬ {day.day}</strong><span>Доход $ {day.income} · Расход $ {day.expenses} · Итог {day.net >= 0 ? '+' : '−'}$ {Math.abs(day.net)}</span></header>{day.entries.map(entry => <div className={entry.amount > 0 ? 'finance-row income' : 'finance-row expense'} key={entry.id}><time>{entry.time}</time><span>{entry.description}</span><b>{entry.amount > 0 ? '+' : '−'}${Math.abs(entry.amount)}</b></div>)}</article>)}</section>}{game.evidence.length > 0 && <section className="evidence-file"><div className="evidence-heading"><span>CASE FILE · ROUTE 9</span><b>НАЙДЕННЫЕ УЛИКИ · {game.evidence.length}</b></div>{game.evidence.map(item=><article className="evidence-item" key={item.id}><small>{item.location}</small><b>{item.title}</b><p>{item.detail}</p></article>)}</section>}<div className="journal">{game.journal.map((e, i) => <article className={e.kind} key={i}><time>{e.time}</time><p>{e.text}</p></article>)}</div></div>}
      {screen === 'plan' && <div className="plan">{['РЕСЕПШЕН|Стойка, книга, телефон','ГОСТЕВЫЕ НОМЕРА|Коридор и восемь комнат','ПРАЧЕЧНАЯ|Служебное помещение','КОМНАТА НАБЛЮДЕНИЯ|Мониторы камер','КОМНАТА ВЛАДЕЛЬЦА|Личные вещи прежнего хозяина','ПАРКОВКА|Въезд с трассы 9'].map((v, i) => <button key={v} className="plan-place" onClick={()=>{if(i===0)setScreen('desk');else if(i===1)setScreen('rooms');else if(i===2)setScreen('laundry');else if(i===3)setScreen('cameras');else if(i===4)setScreen('owner-room');else if(i===5)setScreen('parking');else setNotice('Эта локация появится в следующем этапе разработки.')}}><b>0{i+1}</b><strong>{v.split('|')[0]}</strong><small>{v.split('|')[1]}</small></button>)}</div>}
      {['phone','journal','plan','cameras','owner-room'].includes(screen) && <WorldExits screen={screen} onNavigate={(target) => { setScreen(target); setModal(null); setNotice(''); }}/>}
      <div className="shift"><div><b>{game.night ? 'НОЧНАЯ СМЕНА' : 'ВЕЧЕРНЯЯ СМЕНА'}</b><small>{game.night ? 'До рассвета' : 'До закрытия мотеля'}</small></div><button className="primary" disabled={game.night && (game.nightMinute < 29 * 60 + 59 || !!game.activeEvent)} onClick={nextShift}>{game.night ? <Sun size={16}/> : <Moon size={16}/>} {game.night ? (game.nightMinute < 29 * 60 + 59 ? 'Дождаться рассвета' : 'Закончить смену') : 'Закончить день'}</button></div>
    </section>
    {tutorialHint && <aside className="tutorial-guide" role="status" aria-live="polite">
      <span className="tutorial-mark">M</span>
      <div className="tutorial-copy"><small>ПЕРВАЯ СМЕНА · ПОДСКАЗКА</small><b>{tutorialHint.title}</b><p>{tutorialHint.body}</p></div>
      <button aria-label="Скрыть подсказку" onClick={() => setDismissedTutorials(items => [...items, tutorialHint!.id])}>{tutorialHint.action === 'ОТКРЫТЬ ПОЗЖЕ' ? '×' : 'ПОНЯТНО'}</button>
    </aside>}
    {notice && <button className="toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
    {modal && <div className="backdrop" onClick={closeModal}><div className="modal" onClick={e => e.stopPropagation()}><button className="close" onClick={closeModal}><X/></button>
      {modal === 'saves' && <div className="save-manager"><small className="eyebrow">LOCAL STORAGE · ROUTE 9</small><h2>Сохранения</h2><p>Автосохранение работает отдельно. Здесь можно хранить три ручные точки прогресса и загружать любую из них.</p><div className="save-slots">{saveSlots.map((slot,index)=><article className="save-slot" key={index}><div className="save-slot-info"><b>СЛОТ 0{index+1}</b><small>{slot ? new Date(slot.savedAt).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : 'ПУСТО'}</small>{slot && <small>ДЕНЬ {slot.state.day} · {slot.state.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ${slot.state.money}</small>}</div><div className="save-slot-actions"><button onClick={()=>saveToSlot(index+1)}>Сохранить</button><button disabled={!slot} onClick={()=>loadFromSlot(index+1)}>Загрузить</button></div></article>)}</div></div>}
      {modal === 'dawn-report' && lastShiftReport && <section className="dawn-report"><small className="eyebrow">УТРЕННИЙ РАСЧЁТ · ROUTE 9 · ДЕНЬ {lastShiftReport.day}</small><h2>Смена завершена</h2><p>Гости покинули мотель. Сводка за прошедшую ночь готова.</p><div className="dawn-report-balance"><small>БАЛАНС ПОСЛЕ РАСЧЁТА</small><strong className={lastShiftReport.closingBalance<0?'negative':''}>${lastShiftReport.closingBalance}</strong><span>Было ${lastShiftReport.openingBalance} · Изменение {lastShiftReport.net>=0?'+':''}${lastShiftReport.net}</span></div><div className="dawn-report-grid"><div><small>ДОХОД</small><b>+${lastShiftReport.income}</b></div><div><small>РАСХОДЫ</small><b>−${lastShiftReport.expenses}</b></div><div><small>СОДЕРЖАНИЕ МОТЕЛЯ</small><b>−${lastShiftReport.operatingCost}</b></div><div><small>НОМЕРА К УБОРКЕ</small><b>{lastShiftReport.roomsToClean}</b></div><div><small>ГРЯЗНОЕ БЕЛЬЁ</small><b>{lastShiftReport.dirtyLaundry}</b></div><div><small>ЧИСТОЕ БЕЛЬЁ</small><b>{lastShiftReport.cleanLaundry}</b></div></div>{lastShiftReport.maintenanceWarnings.length>0 && <p className="dawn-report-warning">ТРЕБУЮТ ВНИМАНИЯ: {lastShiftReport.maintenanceWarnings.map(system=>system==='heating'?'ОТОПЛЕНИЕ':system==='plumbing'?'ВОДОПРОВОД':'ЭЛЕКТРИКА').join(' · ')}</p>}<p className="dawn-report-note">Проверь номера, подготовь бельё и реши, какие системы требуют ремонта до следующей ночи.</p><button className="primary wide" onClick={()=>setModal(null)}>Продолжить смену</button></section>}
      {modal === 'guest' && game.guest && <div className="guest-dialog"><div className={`guest-dialog-portrait reaction-${game.flags.includes('guest-bell-exposed') ? 'exposed' : game.docs ? 'documents' : game.inspected ? 'inspected' : 'idle'}`}><img src={game.guest.id === 'bell' ? (game.flags.includes('guest-bell-exposed') || game.inspected || game.docs ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : game.guest.id === 'miller' ? (game.inspected || game.docs ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : game.guest.id === 'june' ? '/assets/characters/june-holloway.svg' : game.guest.id === 'frank' ? '/assets/characters/frank-dwyer.svg' : game.guest.id === 'nora' ? '/assets/characters/nora-whitcomb.svg' : game.guest.id === 'regular-margaret' ? '/assets/characters/regular-margaret.svg' : game.guest.id === 'regular-daniel' ? '/assets/characters/regular-daniel.svg' : game.guest.id === 'regular-robert' ? '/assets/characters/regular-robert.svg' : game.guest.id === 'regular-susan' ? '/assets/characters/regular-susan.svg' : (game.inspected || game.docs ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} className={game.inspected || game.docs || game.flags.includes('guest-bell-exposed') ? 'wary' : 'neutral'} alt={game.guest.name} /><span className="guest-reaction-caption">{game.flags.includes('guest-bell-exposed') ? 'НЕ ОТВОДИТ ВЗГЛЯД' : game.docs ? 'СЛЕДИТ ЗА ТВОИМИ РУКАМИ' : game.inspected ? 'НАПРЯЖЁН' : 'ЖДЁТ'}</span></div><div className="guest-dialog-content"><small className="eyebrow">РЕГИСТРАЦИЯ · НОМЕР {game.guest.room}</small><h2>{game.guest.name}</h2><p>{game.guest.detail}</p><blockquote>«{guestGreeting(game, game.guest)}»</blockquote><section className="guest-economy"><div className="guest-economy-main"><small>ОПЛАТА ЗА НОЧЬ</small><strong>+${game.guest.price}</strong></div><div className="guest-economy-stats"><span>СОДЕРЖАНИЕ НОМЕРА <b>−$4 / НОЧЬ</b></span><span>ПРОГНОЗ К УТРУ <b>{shiftForecast.projectedBalanceIfAccepted === null ? 'НЕТ СВОБОДНОГО НОМЕРА' : '$' + shiftForecast.projectedBalanceIfAccepted}</b></span></div><p>Оплата поступит при заселении. Каждый занятый номер добавляет $4 к ночным расходам.</p></section>{game.guest.suspicious && <section className="document-assessment"><small>ПОДОЗРИТЕЛЬНЫЙ ГОСТЬ · ПОВЫШЕННАЯ ОПЛАТА</small><p>{game.guest.id === 'bell' ? 'Личность не подтверждена: вместо удостоверения — листок с именем от руки. Он платит необычно много за тишину.' : game.guest.id === 'june' ? 'Документы настоящие, но багаж не соответствует обстоятельствам: гостья промокла под дождём, а чемодан совершенно сухой. Она предлагает повышенную оплату и просит не открывать его.' : 'Документы выглядят подлинными, но гостья знает о шестом номере до того, как ты предложил комнаты. У неё есть старый ключ без номера, и она предлагает необычно высокую оплату.'} Заселение принесёт деньги, но ночью возможны последствия. Отказ означает потерю всей предложенной суммы.</p></section>}{game.guestMemory[game.guest.id] && <p className="note">ПОВТОРНЫЙ ВИЗИТ · {game.guestMemory[game.guest.id].visits} · {game.guestMemory[game.guest.id].lastOutcome === 'refused' ? 'В ПРОШЛЫЙ РАЗ ЕМУ ОТКАЗАЛИ' : 'В ПРОШЛЫЙ РАЗ ЕГО ЗАСЕЛИЛИ'} · {Math.max(0, game.day - game.guestMemory[game.guest.id].lastDay)} ДН. С ПОСЛЕДНЕЙ ВСТРЕЧИ</p>}<div className="document"><FileText/><span><b>Документ</b><small>{game.docs ? game.guest.document : 'Документ ещё не проверен'}</small></span><button onClick={checkDocs}>Проверить</button></div>{game.docs && <div className="document-assessment"><small>РЕЗУЛЬТАТ ПРОВЕРКИ</small><p>{guestDocumentAssessment(game.guest)}</p>{game.guest.id === 'bell' && !game.flags.includes('guest-bell-exposed') && <button className="warning-choice" onClick={confront}>Предъявить несоответствие</button>}{game.guest.id === 'bell' && game.flags.includes('guest-bell-exposed') && <p className="note">Белл отрицает, что выдавал эту бумагу за удостоверение.</p>}</div>}{activeGuestRequest && <section className="guest-request"><small>ПРОСЬБА ГОСТЯ</small><b>{activeGuestRequest.title}</b><p>{activeGuestRequest.detail}</p>{game.flags.includes('guest-request-' + game.guest!.id + '-' + activeGuestRequest.id + '-fulfilled') ? <span className="request-result fulfilled">ПРОСЬБА ВЫПОЛНЕНА</span> : game.flags.includes('guest-request-' + game.guest!.id + '-' + activeGuestRequest.id + '-declined') ? <span className="request-result">ТЫ ОТКАЗАЛ · ГОСТЬ ЗАПОМНИТ</span> : <div className="request-actions"><button onClick={()=>respondToRequest('decline')}>Отказать</button><button className="primary" disabled={game.money < activeGuestRequest.cost} onClick={()=>respondToRequest('fulfill')}>{activeGuestRequest.cost > 0 ? 'Выполнить (стоимость: ' + activeGuestRequest.cost + ')' : 'Пообещать'}</button></div>}</section>}{!isRegularGuest(game.guest) && game.inspected && <section className="document-assessment"><small>ЗАМЕЧЕННАЯ ДЕТАЛЬ</small><p>{game.evidence.find(item => item.id === 'guest-observed-' + game.guest!.id + '-' + game.day)?.detail ?? 'Ты уже осматривал этого гостя.'}</p>{game.flags.includes('guest-questioned-' + game.guest!.id + '-' + game.day) ? <><p className="note">{game.evidence.find(item => item.id === 'guest-response-' + game.guest!.id + '-' + game.day)?.detail}</p>{game.flags.includes('guest-confronted-' + game.guest!.id + '-' + game.day) ? <p className="note">РАЗГОВОР ЗАВЕРШЁН · {game.evidence.some(item => item.id === 'guest-confession-' + game.guest!.id + '-' + game.day) ? 'ПРИЗНАНИЕ ДОБАВЛЕНО В ДЕЛО' : 'ГОСТЬ ОТКАЗАЛСЯ ОТВЕЧАТЬ'}</p> : <button className="warning-choice" onClick={pressContradiction}>Потребовать объяснений</button>}</> : <button className="warning-choice" onClick={askAboutObservation}>Спросить о странности</button>}</section>}<div className="modal-actions">{!isRegularGuest(game.guest) && <button onClick={inspect}>Осмотреть</button>}<button onClick={refuse}>Отказать</button><button className="primary" disabled={shiftForecast.potentialGuestPrice===null} onClick={accept}>{shiftForecast.potentialGuestPrice===null ? 'НЕТ СВОБОДНОГО НОМЕРА' : 'Заселить · +$' + game.guest.price}</button></div></div></div>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">НОЧНОЕ СОБЫТИЕ · {time}</small><h2>{activeNightEvent?.title ?? 'Ночное событие'}</h2><div className="figure">{game.activeEvent === 'phone-whisper' ? 'INCOMING CALL' : game.activeEvent === 'room-knock' ? 'ROOM · 3 KNOCKS'  : game.activeEvent === 'resident-movement' ? 'ROOM · FOOTSTEPS' : game.activeEvent === 'resident-corridor' ? 'HALLWAY · FIGURE' : game.activeEvent === 'room-08-camera' ? 'CAM 04 · ROOM 08' : game.activeEvent === 'room-08-knock' ? 'CAM 04 · AUDIO' : game.activeEvent === 'room-08-call' ? 'PHONE LINE · ROOM 08' : game.activeEvent === 'room-08-aftercall' ? (game.flags.includes('room-08-call-answered') ? 'OWNER ROOM · 3 KNOCKS' : 'DISCONNECTED · PHONE LINE') : game.activeEvent === 'june-suitcase' ? 'ROOM · SUITCASE' : game.activeEvent === 'frank-engine' ? 'PARKING · ENGINE' : game.activeEvent === 'nora-knock' ? 'ROOM 06 · VOICE' : game.activeEvent === 'electrical-failure' ? 'RECEPTION · BREAKER' : game.activeEvent === 'plumbing-leak' ? 'LAUNDRY · WATER' : game.activeEvent === 'heating-failure' ? 'ROOM · NO HEAT' : game.activeEvent === 'confession-echo' ? 'MOTEL · ECHO' : 'CAM 01 · NO SIGNAL'}</div><p>{activeNightEvent?.description ?? 'В мотеле происходит что-то странное.'}</p>{game.activeEvent === 'phone-whisper' ? <div className="phone-event-actions"><button onClick={() => { setGame(g => resolvePhoneWhisper(g, 'answer')); setModal(null); setScreen('phone'); }}>Поднять трубку</button><button className="primary" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'ignore')); setModal(null); }}>Не отвечать</button>{(game.inventory.some(item => item.id === 'warning-card' && !item.usedAt) || game.flags.includes('warning-card-prepared')) && <button className="warning-choice" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'follow-note')); setModal(null); }}>Вспомнить предупреждение</button>}</div> : game.activeEvent === 'room-08-camera' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'record')); setModal(null); }}>Сохранить кадр</button><button onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'switch')); setModal(null); }}>Переключить камеру</button></div> : game.activeEvent === 'room-08-knock' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'listen')); setModal(null); }}>Усилить звук</button><button onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'leave')); setModal(null); }}>Выключить звук</button></div> : game.activeEvent === 'room-08-call' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'answer')); setModal(null); }}>Ответить</button><button onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'hangup')); setModal(null); }}>Оборвать соединение</button></div> : game.activeEvent === 'room-08-aftercall' ? <div className="phone-event-actions">{game.flags.includes('room-08-call-answered') ? <><button className="primary" onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'inspect-owner-room')); setModal(null); }}>Войти в комнату владельца</button><button onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'stay-owner-room')); setModal(null); }}>Не входить</button></> : <><button className="primary" onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'check-line')); setModal(null); }}>Проверить телефонный кабель</button><button onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'leave-line')); setModal(null); }}>Оставить всё как есть</button></>}</div> : game.activeEvent === 'electrical-failure' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveMaintenanceNightEvent(g, 'inspect')); setModal(null); }}>Проверить щиток</button><button onClick={() => { setGame(g => resolveMaintenanceNightEvent(g, 'stay')); setModal(null); }}>Остаться за стойкой</button></div> : game.activeEvent === 'plumbing-leak' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveMaintenanceNightEvent(g, 'shut')); setModal(null); }}>Перекрыть вентиль</button><button className="warning-choice" onClick={() => { setGame(g => resolveMaintenanceNightEvent(g, 'inspect')); setModal(null); }}>Осмотреть прачечную</button></div> : game.activeEvent === 'heating-failure' ? <div className="phone-event-actions"><button className="primary" disabled={game.money < 3} onClick={() => { setGame(g => resolveMaintenanceNightEvent(g, 'blanket')); setModal(null); }}>Отнести одеяло · $3</button><button onClick={() => { setGame(g => resolveMaintenanceNightEvent(g, 'ignore')); setModal(null); }}>Не вмешиваться</button></div> : game.activeEvent === 'june-suitcase' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'keep')); setModal(null); }}>Сдержать обещание · не открывать</button><button className="warning-choice" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'open')); setModal(null); }}>Открыть чемодан</button></div> : game.activeEvent === 'frank-engine' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'wake')); setModal(null); }}>Разбудить Фрэнка</button><button onClick={() => { setGame(g => resolveGuestNightIncident(g, 'ignore')); setModal(null); }}>Не вмешиваться</button></div> : game.activeEvent === 'confession-echo' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveConfessionEcho(g, 'investigate')); setModal(null); }}>Проверить источник</button><button onClick={() => { setGame(g => resolveConfessionEcho(g, 'stay')); setModal(null); }}>Остаться за стойкой</button></div> : game.activeEvent === 'nora-knock' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'leave')); setModal(null); }}>Не открывать дверь</button><button className="warning-choice" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'check')); setModal(null); }}>Проверить голос</button></div> : <button className="primary wide" onClick={() => { setGame(g => resolveNightEvent(g)); setModal(null); setScreen(game.activeEvent === 'resident-corridor' ? 'rooms' : 'journal'); }}>Закрыть запись</button>}</>}
    </div></div>}
  </main>;
}
