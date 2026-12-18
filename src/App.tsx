import { useEffect, useRef, useState } from 'react';
import { BookOpen, Camera, FileText, Moon, Phone, Save, ShieldAlert, Sun, Wallet, X, ArrowLeft, ArrowRight, ArrowUpRight, DoorOpen, Volume2, VolumeX } from 'lucide-react';
import {
  STORAGE_KEY, advanceShift, advanceNightTime, appendJournal, cleanRoom, formatNightTime, inspectGuest, getGuestRequest, resolveGuestRequest,
  loadGame, resolveGuest, resolveNightEvent, serializeGame, verifyGuestDocuments,
  discoverEvidence, inspectCamera, recordCameraFigure, takeInventoryItem, useInventoryItem, canUseInventoryItem, resolvePhoneWhisper, guestGreeting, guestDocumentAssessment, confrontGuestLie, type Evidence, type Entry, type GameState, type InventoryItem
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
    phone: { title: 'ТЕЛЕФОН', hint: 'Старый аппарат соединён с междугородней линией.', action: 'Подойти к телефону' }
  };
  const interact = (id: string) => {
    setActiveObject(null);
    if (id === 'window') onNotice(night ? 'За стеклом только дождь. На парковке никого не видно.' : 'Старая трасса 9 почти пуста. Дождь скрывает дальний поворот.');
    else if (id === 'book') onBook();
    else if (id === 'keys') onNotice('На крючках висят ключи от свободных номеров. Один крючок пуст.');
    else if (id === 'guest') { if (hasGuest) onGuest(); else onNotice('У стойки никого нет. В мотеле тихо.'); }
    else if (id === 'phone') onPhone();
  };
  const selectedObject = activeObject ? objectInfo[activeObject] : null;
  return <div className="lobby-scene">
    <svg viewBox="0 0 360 640" role="img" aria-label="Интерьер старого семейного мотеля: стойка регистрации, дождливое окно и тёплая лампа" preserveAspectRatio="xMidYMid meet">
      <image href="/assets/backgrounds/reception-portrait.svg" x="0" y="0" width="360" height="640" preserveAspectRatio="none"/>
      <g className={hasGuest ? "lobby-guest waiting" : "lobby-guest"}>
        <ellipse cx="180" cy="420" rx="47" ry="7" fill="#080807" opacity=".65"/>
        <image href={guestId === 'bell' ? (guestMood !== 'neutral' ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : guestId === 'miller' ? (guestMood === 'wary' ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : (guestMood === 'wary' ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} x="130" y="205" width="100" height="220" preserveAspectRatio="xMidYMax meet" role="img" aria-label={guestId === 'bell' ? (guestMood === 'guarded' ? 'Мистер Белл, настороженный после разоблачения' : 'Мистер Белл у стойки регистрации') : guestId === 'miller' ? 'Томас Миллер у стойки регистрации' : 'Эвелин Харпер у стойки регистрации'}/>
      </g>
      <g transform="translate(264 22)">
        <rect width="72" height="30" rx="2" fill="#171714" stroke="#806a49"/>
        <text x="36" y="20" textAnchor="middle" fill="#c4a878" fontSize="13" fontFamily="monospace">{time}</text>
      </g>
      <g className="rain-streaks" opacity=".38" stroke="#c3d0ca" strokeWidth="1.5">
        <path d="M54 68L43 123M93 70L80 139M145 69L132 126M211 68L199 132M265 70L252 139M312 68L300 126"/>
      </g>
      <ellipse className="lamp-aura" cx="73" cy="403" rx="72" ry="57" fill="#e9b55b" opacity=".12"/>
    </svg>
    {(['window','book','keys','guest','phone'] as const).map(id => <button key={id} className={`scene-hotspot hotspot-${id}${activeObject === id ? ' selected' : ''}`} aria-label={objectInfo[id].title} aria-expanded={activeObject === id} onClick={() => setActiveObject(activeObject === id ? null : id)}><span className="hotspot-pip"/>{activeObject === id && <span className="hotspot-tag">{objectInfo[id].title}</span>}</button>)}
    <ScenePortals exits={[{id:'rooms',label:'КОРИДОР',side:'left'},{id:'parking',label:'ВЫХОД НА ПАРКОВКУ',side:'right'}]} onNavigate={onNavigate}/>
    {selectedObject && activeObject && <div className={`scene-interaction scene-interaction-${activeObject}`} role="group" aria-label={selectedObject.title}>
      <button className="scene-interaction-close" aria-label="Закрыть" onClick={() => setActiveObject(null)}>×</button>
      <small>{selectedObject.title}</small><p>{selectedObject.hint}</p>
      <button className="scene-interaction-action" onClick={() => interact(activeObject)}>{selectedObject.action} <span>→</span></button>
    </div>}
  </div>;
}


function CameraRoom({ game, time, onAdvance, onNotice, onInspect, onRecord }: { game: GameState; time: string; onAdvance: () => void; onNotice: (message: string) => void; onInspect: (cameraId: string) => void; onRecord: () => void }) {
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
  const signalLost = game.night && active === 'stairs' && minute >= 24 * 60 + 40 && minute < 25 * 60;
  const hallShadow = game.night && active === 'hall' && minute >= 26 * 60 + 10 && minute < 26 * 60 + 30;
  const signalFlicker = game.night && !signalLost && ((minute >= 23 * 60 + 50 && minute < 23 * 60 + 55) || (minute >= 27 * 60 + 40 && minute < 27 * 60 + 50));
  const inspect = () => {
    onInspect(active);
    const messages: Record<string,string> = {
      parking: anomaly ? 'На парковке неподвижно стоит человек. Камера не фиксирует ни одного движения.' : 'Мокрый асфальт отражает вывеску мотеля. У обочины никого нет.',
      hall: 'Коридор пуст. Свет у номера 04 иногда мерцает.',
      laundry: 'Сушильная машина остановилась. Дверца медленно покачивается.',
      stairs: 'Запасная дверь закрыта. На полу виден мокрый след.'
    };
    onNotice(signalLost ? 'На мониторе нет изображения. Слышен тихий щелчок реле, хотя система не должна отключаться.' : hallShadow ? 'На одном кадре в конце коридора виден силуэт. Следующий кадр снова пуст.' : messages[active]);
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
        <div className="cctv-scanlines"/><div className="cctv-noise"/>{signalLost && <div className="signal-lost-label">NO SIGNAL <small>CAMERA 04 · CONNECTION LOST</small></div>}{signalFlicker && <div className="signal-flicker-label">SIGNAL INTERFERENCE</div>}
        <div className="cctv-overlay"><span>CAM 0{cameras.findIndex(c=>c.id===active)+1} / {selected.status}</span><span>{time}:43</span></div>
        <div className="cctv-crosshair">+</div>
        {anomaly && <div className="signal-warning">MOTION DETECTED</div>}{hallShadow && <div className="signal-warning">FRAME DIFFERENCE</div>}
      </div>
      <div className="camera-meta"><b>{selected.place}</b><span>{scanned.includes(active) ? 'ПРОВЕРЕНО' : 'ОЖИДАЕТ ПРОВЕРКИ'} · {game.night ? 'LIVE' : 'STANDBY'}</span></div>
    </div>
    <div className="camera-selector">{cameras.map((camera,i)=><button key={camera.id} className={active===camera.id?'selected':''} onClick={()=>setActive(camera.id)}><span>0{i+1}</span><b>{camera.label}</b><small>{scanned.includes(camera.id)?'VIEWED':'SIGNAL OK'}</small></button>)}</div>
    <div className="camera-actions"><button className="secondary-action" onClick={inspect}> <Camera size={15}/> Осмотреть кадр</button><button className="primary" disabled={!game.night || !!game.activeEvent || game.nightMinute >= 29 * 60 + 59} onClick={onAdvance}><ShieldAlert size={16}/>{game.activeEvent ? 'Разберись с событием' : game.night ? 'Сканировать · +20 мин.' : 'Ожидание ночной смены'}</button></div>
    {active === 'parking' && anomaly && <div className="camera-record"><div><b>НЕСООТВЕТСТВИЕ В КАДРЕ</b><small>{game.flags.includes('camera-recorded-figure') ? 'ЗАПИСЬ СОХРАНЕНА В ДЕЛО' : scanned.includes('parking') ? 'ОБЪЕКТ ДОСТУПЕН ДЛЯ ФИКСАЦИИ' : 'СНАЧАЛА ОСМОТРИ КАДР'}</small></div><button disabled={!scanned.includes('parking') || game.flags.includes('camera-recorded-figure')} onClick={onRecord}>{game.flags.includes('camera-recorded-figure') ? 'ЗАПИСАНО ✓' : 'СОХРАНИТЬ КАДР'}</button></div>}
    <p className="camera-footnote">Камеры записывают изображение с задержкой. Иногда запись показывает то, чего нет перед глазами.</p>
  </section>;
}


function CorridorScene({ game, onEnter, onNavigate }: { game: GameState; onEnter: (id: string) => void; onNavigate: (target: string) => void }) {
  const [selected, setSelected] = useState('04');
  const status = game.rooms[selected];
  const touchDoor = (id: string) => {
    if (selected === id) onEnter(id);
    else setSelected(id);
  };
  return <section className="corridor-room">
    <div className="corridor-scene" aria-label="Коридор гостевых номеров старого мотеля">
      <img className="corridor-art" src="/assets/backgrounds/corridor-portrait.svg" alt="" aria-hidden="true"/>
      <div className="corridor-doors">
        {Object.entries(game.rooms).slice(0,4).map(([id,state])=><button key={id} className={'corridor-door '+state+(selected===id?' chosen':'')} onClick={()=>touchDoor(id)} aria-label={'Номер '+id+', '+state}><span>{id}</span><i/><small>{state==='occupied'?'●':state==='dirty'?'!':'—'}</small></button>)}
      </div>
      <div className="corridor-doors far">
        {Object.entries(game.rooms).slice(4).map(([id,state])=><button key={id} className={'corridor-door '+state+(selected===id?' chosen':'')} onClick={()=>setSelected(id)}><span>{id}</span><i/><small>{state==='occupied'?'●':state==='dirty'?'!':'—'}</small></button>)}
      </div>
      <div className="corridor-vignette"/>
      <ScenePortals exits={[{id:'desk',label:'РЕСЕПШЕН',side:'left'},{id:'parking',label:'ПАРКОВКА',side:'right'}]} onNavigate={onNavigate}/>
    </div>
    <div className="corridor-title"><div><small>ВЫБРАННАЯ ДВЕРЬ · ПОВТОРНОЕ НАЖАТИЕ — ВОЙТИ</small><b>НОМЕР {selected}</b></div><span className={'room-state '+status}>{status==='free'?'СВОБОДЕН':status==='occupied'?'ГОСТЬ ВНУТРИ':'ТРЕБУЕТ УБОРКИ'}</span></div>
    <p className="corridor-detail">{status==='free'?'За этой дверью тихо. Номер подготовлен для нового постояльца.':status==='occupied'?'Из-за двери доносится едва различимое движение. Гость ещё внутри.':'На полу видны мокрые следы. Номер ждёт уборки.'}</p>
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

function GuestRoomScene({ game, roomId, onClean, onNotice, onEvidence, onNavigate, onTakeItem, inventory, selectedItem, onUseItem }: { game: GameState; roomId: string; onClean: () => void; onNotice: (message: string) => void; onEvidence: (evidence: Evidence) => void; onNavigate: (target: string) => void; onTakeItem: (item: Omit<InventoryItem, 'usedAt'>) => void; inventory: InventoryItem[]; selectedItem: InventoryItem | null; onUseItem: (id: string, targetId: string, targetLabel: string) => void }) {
  const status = game.rooms[roomId];
  const [inspected, setInspected] = useState<string[]>([]);
  const [activeObject, setActiveObject] = useState<string | null>(null);
  const lateNight = game.night && game.nightMinute >= 26 * 60;
  const anomaly = lateNight && roomId === '04' && game.flags.includes('parking-figure');
  const objects = [
    { id:'bed', label:'Кровать', detail: status === 'occupied' ? 'Покрывало смято. Гость, похоже, не спит.' : status === 'dirty' ? 'Простыни сбиты, на краю матраса темнеет влажное пятно.' : 'Постель аккуратно застелена. На подушке осталась едва заметная вмятина.' },
    { id:'phone', label:'Телефон', detail: 'Старый телефонный аппарат. Провод уходит в стену; на корпусе нет номера службы приёма.' },
    { id:'closet', label:'Шкаф', detail: status === 'occupied' ? 'За дверцей виднеется одежда постояльца. Ты не станешь трогать чужие вещи.' : 'Пустой шкаф пахнет древесиной и средством от моли.' },
    { id:'window', label:'Окно', detail: anomaly ? 'В стекле отражается силуэт у двери. Ты оборачиваешься — комната пуста.' : 'За окном парковка и мокрая трасса. В стекле отражается только тусклая лампа.' },
    { id:'bath', label:'Ванная', detail: status === 'dirty' ? 'Кран капает. На плитке тянется грязный след к сливу.' : 'В ванной холодно. Зеркало запотело по краям, хотя вода выключена.' },
    { id:'table', label:'Тумбочка', detail: 'На тумбочке лежит рекламная карточка мотеля. На обороте карандашом выведено: «Не отвечай, если позвонят изнутри».' }
  ];
  const inspectObject = (item: typeof objects[number]) => {
    setInspected(prev => prev.includes(item.id) ? prev : [...prev, item.id]);
    onNotice(item.detail);
    if (item.id === 'table') onEvidence({ id:'room-card-warning', title:'Записка на рекламной карточке', detail:'На обороте рекламной карточки мотеля карандашом написано: «Не отвечай, если позвонят изнутри». Почерк торопливый, но надпись сделана недавно.', location:'Номер '+roomId+' · тумбочка' });
    if (item.id === 'window' && anomaly) onEvidence({ id:'room-window-reflection', title:'Отражение у двери', detail:'В оконном стекле на мгновение появился силуэт прямо за спиной. В комнате никого нет, а дверь заперта изнутри.', location:'Номер '+roomId+' · окно' });
    setActiveObject(null);
  };
  const selectedObject = objects.find(item => item.id === activeObject);
  return <section className="guest-room">
    <div className="guest-room-top"><span>ВНУТРИ НОМЕРА · ROOM {roomId}</span><span>{game.night ? 'NIGHT' : 'EVENING'}</span></div>
    <div className={'room-interior '+status+(anomaly?' room-anomaly':'')} role="group" aria-label="Интерьер гостевого номера мотеля">
      <img className="room-art" src="/assets/backgrounds/room-07-portrait.svg" alt="" aria-hidden="true"/>
      {status==='dirty' && <div className="room-stain"/>}
      {status==='occupied' && <div className="room-suitcase"/>}
      {anomaly && <div className="room-reflection"/>}
      <div className="room-vignette"/>
      {objects.map(item=><button key={item.id} className={'room-hotspot object-'+item.id+(inspected.includes(item.id)?' inspected':'')+(activeObject===item.id?' selected':'')} aria-label={'Выбрать: '+item.label} aria-expanded={activeObject===item.id} onClick={()=>setActiveObject(activeObject===item.id?null:item.id)}><span>{inspected.includes(item.id)?'✓':''}</span></button>)}
      {status==='dirty' && <button className="room-hotspot object-clean" aria-label="Убрать номер" onClick={onClean}><span>УБРАТЬ</span></button>}
      <ScenePortals exits={[{id:'rooms',label:'В КОРИДОР',side:'right'}]} onNavigate={onNavigate}/>
      {selectedObject && <div className={'world-object-card room-object-card object-card-'+selectedObject.id} role="group" aria-label={selectedObject.label}>
        <button className="world-object-close" aria-label="Закрыть" onClick={()=>setActiveObject(null)}>×</button>
        <small>ОБЪЕКТ · ROOM {roomId}</small><b>{selectedObject.label}</b><p>{selectedObject.detail}</p>
        <button className="world-object-action" onClick={()=>inspectObject(selectedObject)}>{inspected.includes(selectedObject.id)?'Осмотреть ещё раз':'Осмотреть'} <span>→</span></button>
         {selectedObject.id === 'table' && !inventory.some(item=>item.id==='warning-card') && <button className="world-object-take" onClick={()=>{onTakeItem({id:'warning-card',title:'Карточка с предупреждением',detail:'Рекламная карточка мотеля. На обороте карандашом написано: «Не отвечай, если позвонят изнутри».',source:'Номер '+roomId+' · тумбочка'});setActiveObject(null);}}>Взять предмет <span>＋</span></button>}
         {selectedItem && <button className="world-object-use" onClick={()=>onUseItem(selectedItem.id, selectedObject.id, selectedObject.label)}>Применить «{selectedItem.title}» здесь</button>}
      </div>}
    </div>
    <div className="room-inspection-heading"><div><small>GUEST ROOM · КОСНИСЬ ПРЕДМЕТА</small><b>НОМЕР {roomId}</b></div><span className={'room-state '+status}>{status==='free'?'ПОДГОТОВЛЕН':status==='occupied'?'ЗАНЯТ':'НЕ УБРАН'}</span></div>
    <p className="room-description">{status==='occupied'?'Гость находится внутри. Можно осмотреть только то, что видно с порога.':status==='dirty'?'После выезда остались следы пребывания. Номер закрыт для новых постояльцев.':'Номер пуст. Всё выглядит привычно, но тишина здесь кажется неестественной.'}</p>
    <p className="corridor-note">Некоторые детали выглядят иначе, если задержать на них взгляд.</p>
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
      { id:'parking', label:'НАРУЖУ · ПАРКОВКА', direction:'right' }
    ],
    'guest-room': [{ id:'rooms', label:'ВЫЙТИ В КОРИДОР', direction:'left' }],
    parking: [{ id:'desk', label:'ВОЙТИ В МОТЕЛЬ', direction:'left' }],
    cameras: [
      { id:'desk', label:'К РЕСЕПШЕНУ', direction:'left' },
      { id:'parking', label:'КАМЕРА · ПАРКОВКА', direction:'right' }
    ],
    phone: [{ id:'desk', label:'ВЕРНУТЬСЯ К СТОЙКЕ', direction:'left' }],
    journal: [{ id:'desk', label:'ЗАКРЫТЬ КНИГУ', direction:'left' }],
    plan: [{ id:'desk', label:'НАЗАД К РЕСЕПШЕНУ', direction:'left' }]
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
  const [screen, setScreen] = useState('desk');
  const [selectedRoom, setSelectedRoom] = useState('04');
  const [modal, setModal] = useState<'guest'|'phone'|'event'|'saves'|null>(null);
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
  const selectedInventoryItem = game.inventory.find(item => item.id === selectedInventoryId && !item.usedAt) ?? null;
  const time = game.night ? formatNightTime(game.nightMinute) : '18:40';
  const log = (text: string, kind: Entry['kind'] = 'normal') => setGame(g => appendJournal(g, text, kind));
  // Ordinary work takes a little time during the night; scheduled incidents can interrupt it.
  const timed = (state: GameState, minutes = 5) => advanceNightTime(state, minutes).state;
  const closeModal = () => { if (modal === 'event' && game.activeEvent === 'phone-whisper') { setNotice('Сначала реши, отвечать на звонок или нет.'); return; } if (modal === 'event') setGame(g => resolveNightEvent(g)); setModal(null); };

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
    log('Вы внимательно осмотрели гостя: ' + game.guest.detail, 'warning');
  };
  const checkDocs = () => {
    const guest = game.guest;
    if (!guest) return;
    setGame(g => timed(verifyGuestDocuments(g), 5));
    log('Проверены документы: ' + guest.document, guest.suspicious ? 'warning' : 'good');
    setNotice(guest.suspicious ? 'Документ не подтверждает личность. Решение остаётся за тобой.' : 'Документы выглядят подлинными.');
  };
  const confront = () => {
    if (!game.guest || !game.docs || game.guest.id !== 'bell' || game.flags.includes('guest-bell-exposed')) return;
    setGame(g => confrontGuestLie(g));
    setNotice('Несоответствие зафиксировано в деле. Белл больше не выглядит дружелюбным.');
  };
  const respondToRequest = (decision: 'fulfill' | 'decline') => {
    const result = resolveGuestRequest(game, decision);
    if (result.error) { setNotice(result.error); return; }
    setGame(timed(result.state, 5));
    const request = game.guest ? getGuestRequest(game.guest) : null;
    setNotice(decision === 'fulfill' ? 'Просьба выполнена. Доверие гостя выросло.' + (request?.cost ? ' Расходы: 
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
    }
  };
  const triggerEvent = () => {
    const result = advanceNightTime(game, 20);
    setGame(result.state);
    if (result.event) setModal('event');
    else setNotice('На записи ничего необычного. Время: ' + formatNightTime(result.state.nightMinute) + '.');
  };
  const handleRoom = (id: string, status: string) => {
    if (status === 'dirty') {
      if (game.money < 6) {
        setNotice('Недостаточно денег на уборку. Нужно $6, сейчас у мотеля 
  const enterRoom = (id: string) => { setGame(g => timed(g, 5)); setSelectedRoom(id); setScreen('guest-room'); setNotice(''); };
  const locationTitles: Record<string,string> = {
    desk:'Ресепшен', rooms:'Гостевой коридор', 'guest-room':'Номер '+selectedRoom,
    parking:'Парковка', cameras:'Комната наблюдения', phone:'Телефон', journal:'Книга регистрации'
  };

  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="mark">M</span><div><b>THE MOTEL</b><small>ROUTE 9 · PENNSYLVANIA</small></div></div><div className="topbar-tools"><AmbientAudio night={game.night} phoneRinging={game.activeEvent === 'phone-whisper'} cameraInterference={screen === 'cameras' && game.night && ((game.nightMinute >= 23 * 60 + 50 && game.nightMinute < 23 * 60 + 55) || (game.nightMinute >= 24 * 60 + 40 && game.nightMinute < 25 * 60) || (game.nightMinute >= 27 * 60 + 40 && game.nightMinute < 27 * 60 + 50))}/><div className="status"><span><Wallet size={14}/> ${game.money}</span><span>{time}</span><small>{game.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ДЕНЬ {game.day}</small></div></div></header>
    <section className="content"><div className="heading"><div><small>{game.night ? 'НОЧНАЯ СМЕНА' : 'СЕМЕЙНЫЙ МОТЕЛЬ · СМЕНА'}</small><h1>{locationTitles[screen] ?? 'THE MOTEL'}</h1></div><button className="icon" onClick={save} aria-label="Сохранить"><Save size={17}/></button></div>
      {screen === 'desk' && <><LobbyScene time={time} night={game.night} hasGuest={!!game.guest} guestId={game.guest?.id ?? null} guestMood={game.guest?.id === 'bell' && game.flags.includes('guest-bell-exposed') ? 'guarded' : game.guest && (game.inspected || game.docs) ? 'wary' : 'neutral'} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onGuest={() => game.guest ? setModal('guest') : setNotice('У стойки никого нет. В мотеле тихо.')} onPhone={() => { setScreen('phone'); setModal(null); }} onBook={() => setScreen('journal')}/><div className="scene-caption"><span className="live-dot"/>{game.guest ? 'ГОСТЬ ОЖИДАЕТ У СТОЙКИ · НАЖМИ, ЧТОБЫ ПОГОВОРИТЬ' : 'МОТЕЛЬ · НИКОГО У СТОЙКИ'}</div></>}
      {screen === 'rooms' && <CorridorScene game={game} onEnter={enterRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}}/>}
      {screen === 'guest-room' && <GuestRoomScene game={game} roomId={selectedRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}} onClean={()=>{handleRoom(selectedRoom,'dirty');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {screen === 'parking' && <ParkingScene game={game} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {['guest-room','parking'].includes(screen) && <div className="inventory-overlay"><div className="inventory-label"><span>ИНВЕНТАРЬ</span><small>{game.inventory.filter(item=>!item.usedAt).length} ПРЕДМ.</small></div><div className="inventory-slots">{game.inventory.length === 0 ? <span className="inventory-empty">Пока пусто</span> : game.inventory.map(item=><button key={item.id} className={'inventory-item'+(item.usedAt?' used':'')+(selectedInventoryId===item.id?' active':'')} disabled={!!item.usedAt} onClick={()=>setSelectedInventoryId(selectedInventoryId===item.id?null:item.id)}><b>{item.title}</b><small>{item.usedAt?'ИСПОЛЬЗОВАНО':selectedInventoryId===item.id?'ВЫБРАНО':'ВЫБРАТЬ'}</small></button>)}</div>{selectedInventoryItem && <p className="inventory-hint">{selectedInventoryItem.detail} Коснись объекта и выбери «Применить».</p>}</div>}
       {screen === 'cameras' && <CameraRoom game={game} time={time} onAdvance={triggerEvent} onNotice={setNotice} onInspect={(cameraId)=>setGame(g=>inspectCamera(g,cameraId))} onRecord={()=>setGame(g=>recordCameraFigure(g))}/>}
      {screen === 'phone' && <section className="phone-room"><div className="phone-heading"><small>МЕЖДУГОРОДНЯЯ ЛИНИЯ · 01</small><span className={game.activeEvent === 'phone-whisper' ? 'phone-led ringing' : 'phone-led'}>{game.activeEvent === 'phone-whisper' ? 'INCOMING' : 'STANDBY'}</span></div><div className="phone-table"><div className="phone-shadow"/><div className="phone-handset"><i/><b/><i/></div><div className="phone-base"><div className="phone-speaker"/><div className="phone-dial"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>*</span><span>0</span><span>#</span></div><div className="phone-label">BELL SYSTEM · 1989</div></div></div><div className="phone-status"><b>{game.activeEvent === 'phone-whisper' ? 'ЛИНИЯ ЗАНЯТА' : 'НЕТ ВХОДЯЩИХ ЗВОНКОВ'}</b><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит, хотя никто не набирал номер. Трубка слегка дрожит на рычаге.' : 'В трубке слышен ровный гудок. На корпусе пожелтела наклейка с номером мотеля.'}</p><button className="primary wide" onClick={() => setNotice(game.activeEvent === 'phone-whisper' ? 'Звонок ещё не закончился. Решение нужно принять в появившемся окне.' : 'Гудок обрывается. На линии никого нет.')}>Проверить линию</button></div><p className="phone-footnote">НЕ ОСТАВЛЯЙ ТРУБКУ СНЯТОЙ НА НОЧЬ.</p></section>}
      {screen === 'journal' && <div className="journal-screen">{game.evidence.length > 0 && <section className="evidence-file"><div className="evidence-heading"><span>CASE FILE · ROUTE 9</span><b>НАЙДЕННЫЕ УЛИКИ · {game.evidence.length}</b></div>{game.evidence.map(item=><article className="evidence-item" key={item.id}><small>{item.location}</small><b>{item.title}</b><p>{item.detail}</p></article>)}</section>}<div className="journal">{game.journal.map((e, i) => <article className={e.kind} key={i}><time>{e.time}</time><p>{e.text}</p></article>)}</div></div>}
      {screen === 'plan' && <div className="plan">{['РЕСЕПШЕН|Стойка, книга, телефон','ГОСТЕВЫЕ НОМЕРА|Коридор и восемь комнат','ПРАЧЕЧНАЯ|Служебное помещение','КОМНАТА НАБЛЮДЕНИЯ|Мониторы камер','КОМНАТА ВЛАДЕЛЬЦА|Личные вещи прежнего хозяина','ПАРКОВКА|Въезд с трассы 9'].map((v, i) => <button key={v} className="plan-place" onClick={()=>{if(i===0)setScreen('desk');else if(i===1)setScreen('rooms');else if(i===3)setScreen('cameras');else if(i===5)setScreen('parking');else setNotice('Эта локация появится в следующем этапе разработки.')}}><b>0{i+1}</b><strong>{v.split('|')[0]}</strong><small>{v.split('|')[1]}</small></button>)}</div>}
      {['phone','journal','plan','cameras'].includes(screen) && <WorldExits screen={screen} onNavigate={(target) => { setScreen(target); setModal(null); setNotice(''); }}/>}
      <div className="shift"><div><b>{game.night ? 'НОЧНАЯ СМЕНА' : 'ВЕЧЕРНЯЯ СМЕНА'}</b><small>{game.night ? 'До рассвета' : 'До закрытия мотеля'}</small></div><button className="primary" disabled={game.night && (game.nightMinute < 29 * 60 + 59 || !!game.activeEvent)} onClick={nextShift}>{game.night ? <Sun size={16}/> : <Moon size={16}/>} {game.night ? (game.nightMinute < 29 * 60 + 59 ? 'Дождаться рассвета' : 'Закончить смену') : 'Закончить день'}</button></div>
    </section>
    {notice && <button className="toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
    {modal && <div className="backdrop" onClick={closeModal}><div className="modal" onClick={e => e.stopPropagation()}><button className="close" onClick={closeModal}><X/></button>
      {modal === 'saves' && <div className="save-manager"><small className="eyebrow">LOCAL STORAGE · ROUTE 9</small><h2>Сохранения</h2><p>Автосохранение работает отдельно. Здесь можно хранить три ручные точки прогресса и загружать любую из них.</p><div className="save-slots">{saveSlots.map((slot,index)=><article className="save-slot" key={index}><div className="save-slot-info"><b>СЛОТ 0{index+1}</b><small>{slot ? new Date(slot.savedAt).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : 'ПУСТО'}</small>{slot && <small>ДЕНЬ {slot.state.day} · {slot.state.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ${slot.state.money}</small>}</div><div className="save-slot-actions"><button onClick={()=>saveToSlot(index+1)}>Сохранить</button><button disabled={!slot} onClick={()=>loadFromSlot(index+1)}>Загрузить</button></div></article>)}</div></div>}
      {modal === 'guest' && game.guest && <div className="guest-dialog"><div className="guest-dialog-portrait"><img src={game.guest.id === 'bell' ? (game.flags.includes('guest-bell-exposed') || game.inspected || game.docs ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : game.guest.id === 'miller' ? (game.inspected || game.docs ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : (game.inspected || game.docs ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} className={game.inspected || game.docs || game.flags.includes('guest-bell-exposed') ? 'wary' : 'neutral'} alt={game.guest.name} /></div><div className="guest-dialog-content"><small className="eyebrow">РЕГИСТРАЦИЯ · НОМЕР {game.guest.room}</small><h2>{game.guest.name}</h2><p>{game.guest.detail}</p><blockquote>«{guestGreeting(game, game.guest)}»</blockquote>{game.guestMemory[game.guest.id] && <p className="note">Повторный визит · {game.guestMemory[game.guest.id].visits} · {game.guestMemory[game.guest.id].lastOutcome === 'refused' ? 'В прошлый раз ему отказали' : 'В прошлый раз его заселили'}</p>}<div className="document"><FileText/><span><b>Документ</b><small>{game.docs ? game.guest.document : 'Документ ещё не проверен'}</small></span><button onClick={checkDocs}>Проверить</button></div>{game.docs && <div className="document-assessment"><small>РЕЗУЛЬТАТ ПРОВЕРКИ</small><p>{guestDocumentAssessment(game.guest)}</p>{game.guest.id === 'bell' && !game.flags.includes('guest-bell-exposed') && <button className="warning-choice" onClick={confront}>Предъявить несоответствие</button>}{game.guest.id === 'bell' && game.flags.includes('guest-bell-exposed') && <p className="note">Белл отрицает, что выдавал эту бумагу за удостоверение.</p>}</div>}{getGuestRequest(game.guest) && (() => { const request = getGuestRequest(game.guest)!; const fulfilled = game.flags.includes('guest-request-' + game.guest!.id + '-' + request.id + '-fulfilled'); const declined = game.flags.includes('guest-request-' + game.guest!.id + '-' + request.id + '-declined'); return <section className="guest-request"><small>ПРОСЬБА ГОСТЯ</small><b>{request.title}</b><p>{request.detail}</p>{fulfilled ? <span className="request-result fulfilled">ПРОСЬБА ВЫПОЛНЕНА</span> : declined ? <span className="request-result">ТЫ ОТКАЗАЛ · ГОСТЬ ЗАПОМНИТ</span> : <div className="request-actions"><button onClick={()=>respondToRequest('decline')}>Отказать</button><button className="primary" disabled={game.money < request.cost} onClick={()=>respondToRequest('fulfill')}>{request.cost ? 'Выполнить · Ты внимательно осмотрел гостя. Некоторые детали не сходятся.</p>}<div className="modal-actions"><button onClick={inspect}>Осмотреть</button><button onClick={refuse}>Отказать</button><button className="primary" onClick={accept}>Заселить</button></div></div></div>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">НОЧНОЕ СОБЫТИЕ · {time}</small><h2>{game.activeEvent === 'phone-whisper' ? 'Голос на линии' : game.activeEvent === 'room-knock' ? 'Стук из номера' : 'Кто-то на парковке'}</h2><div className="figure">{game.activeEvent === 'phone-whisper' ? 'INCOMING CALL' : game.activeEvent === 'room-knock' ? 'ROOM 04 · 3 KNOCKS' : 'CAM 01 · NO SIGNAL'}</div><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит сам по себе. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».' : game.activeEvent === 'room-knock' ? (game.flags.includes('guest-bell-admitted') ? 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' : 'Из занятого номера доносится три коротких удара. В книге регистрации никто не отмечал ночных посетителей.') : game.flags.includes('followed-warning') ? 'На записи человек стоит спиной к мотелю. Он не приближается к дверям и не двигается. Ты понимаешь, что предупреждение было не пустыми словами.' : game.flags.includes('guest-bell-refused') ? 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' : 'На записи стоит человек лицом к камере. Лица не разобрать. Когда ты выглядываешь в окно, там никого нет.'}</p>{game.activeEvent === 'phone-whisper' ? <div className="phone-event-actions"><button onClick={() => { setGame(g => resolvePhoneWhisper(g, 'answer')); setModal(null); setScreen('phone'); }}>Поднять трубку</button><button className="primary" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'ignore')); setModal(null); }}>Не отвечать</button>{(game.inventory.some(item => item.id === 'warning-card' && !item.usedAt) || game.flags.includes('warning-card-prepared')) && <button className="warning-choice" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'follow-note')); setModal(null); }}>Вспомнить предупреждение</button>}</div> : <button className="primary wide" onClick={() => { setGame(g => resolveNightEvent(g)); setModal(null); setScreen('journal'); }}>Закрыть запись</button>}</>}
    </div></div>}
  </main>;
}
 + game.money + '.');
        return;
      }
      setGame(g => timed(cleanRoom(g, id), 10));
      log('Убран номер ' + id + '. Расходы на уборку: $6. Номер снова готов к заселению.', 'good');
      setNotice('Номер ' + id + ' убран. Из кассы списано $6.');
    } else {
      setNotice('Номер ' + id + ': ' + (status === 'free' ? 'свободен' : 'гость внутри'));
    }
  };
  const enterRoom = (id: string) => { setGame(g => timed(g, 5)); setSelectedRoom(id); setScreen('guest-room'); setNotice(''); };
  const locationTitles: Record<string,string> = {
    desk:'Ресепшен', rooms:'Гостевой коридор', 'guest-room':'Номер '+selectedRoom,
    parking:'Парковка', cameras:'Комната наблюдения', phone:'Телефон', journal:'Книга регистрации'
  };

  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="mark">M</span><div><b>THE MOTEL</b><small>ROUTE 9 · PENNSYLVANIA</small></div></div><div className="topbar-tools"><AmbientAudio night={game.night} phoneRinging={game.activeEvent === 'phone-whisper'} cameraInterference={screen === 'cameras' && game.night && ((game.nightMinute >= 23 * 60 + 50 && game.nightMinute < 23 * 60 + 55) || (game.nightMinute >= 24 * 60 + 40 && game.nightMinute < 25 * 60) || (game.nightMinute >= 27 * 60 + 40 && game.nightMinute < 27 * 60 + 50))}/><div className="status"><span><Wallet size={14}/> ${game.money}</span><span>{time}</span><small>{game.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ДЕНЬ {game.day}</small></div></div></header>
    <section className="content"><div className="heading"><div><small>{game.night ? 'НОЧНАЯ СМЕНА' : 'СЕМЕЙНЫЙ МОТЕЛЬ · СМЕНА'}</small><h1>{locationTitles[screen] ?? 'THE MOTEL'}</h1></div><button className="icon" onClick={save} aria-label="Сохранить"><Save size={17}/></button></div>
      {screen === 'desk' && <><LobbyScene time={time} night={game.night} hasGuest={!!game.guest} guestId={game.guest?.id ?? null} guestMood={game.guest?.id === 'bell' && game.flags.includes('guest-bell-exposed') ? 'guarded' : game.guest && (game.inspected || game.docs) ? 'wary' : 'neutral'} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onGuest={() => game.guest ? setModal('guest') : setNotice('У стойки никого нет. В мотеле тихо.')} onPhone={() => { setScreen('phone'); setModal(null); }} onBook={() => setScreen('journal')}/><div className="scene-caption"><span className="live-dot"/>{game.guest ? 'ГОСТЬ ОЖИДАЕТ У СТОЙКИ · НАЖМИ, ЧТОБЫ ПОГОВОРИТЬ' : 'МОТЕЛЬ · НИКОГО У СТОЙКИ'}</div></>}
      {screen === 'rooms' && <CorridorScene game={game} onEnter={enterRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}}/>}
      {screen === 'guest-room' && <GuestRoomScene game={game} roomId={selectedRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}} onClean={()=>{handleRoom(selectedRoom,'dirty');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {screen === 'parking' && <ParkingScene game={game} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {['guest-room','parking'].includes(screen) && <div className="inventory-overlay"><div className="inventory-label"><span>ИНВЕНТАРЬ</span><small>{game.inventory.filter(item=>!item.usedAt).length} ПРЕДМ.</small></div><div className="inventory-slots">{game.inventory.length === 0 ? <span className="inventory-empty">Пока пусто</span> : game.inventory.map(item=><button key={item.id} className={'inventory-item'+(item.usedAt?' used':'')+(selectedInventoryId===item.id?' active':'')} disabled={!!item.usedAt} onClick={()=>setSelectedInventoryId(selectedInventoryId===item.id?null:item.id)}><b>{item.title}</b><small>{item.usedAt?'ИСПОЛЬЗОВАНО':selectedInventoryId===item.id?'ВЫБРАНО':'ВЫБРАТЬ'}</small></button>)}</div>{selectedInventoryItem && <p className="inventory-hint">{selectedInventoryItem.detail} Коснись объекта и выбери «Применить».</p>}</div>}
       {screen === 'cameras' && <CameraRoom game={game} time={time} onAdvance={triggerEvent} onNotice={setNotice} onInspect={(cameraId)=>setGame(g=>inspectCamera(g,cameraId))} onRecord={()=>setGame(g=>recordCameraFigure(g))}/>}
      {screen === 'phone' && <section className="phone-room"><div className="phone-heading"><small>МЕЖДУГОРОДНЯЯ ЛИНИЯ · 01</small><span className={game.activeEvent === 'phone-whisper' ? 'phone-led ringing' : 'phone-led'}>{game.activeEvent === 'phone-whisper' ? 'INCOMING' : 'STANDBY'}</span></div><div className="phone-table"><div className="phone-shadow"/><div className="phone-handset"><i/><b/><i/></div><div className="phone-base"><div className="phone-speaker"/><div className="phone-dial"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>*</span><span>0</span><span>#</span></div><div className="phone-label">BELL SYSTEM · 1989</div></div></div><div className="phone-status"><b>{game.activeEvent === 'phone-whisper' ? 'ЛИНИЯ ЗАНЯТА' : 'НЕТ ВХОДЯЩИХ ЗВОНКОВ'}</b><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит, хотя никто не набирал номер. Трубка слегка дрожит на рычаге.' : 'В трубке слышен ровный гудок. На корпусе пожелтела наклейка с номером мотеля.'}</p><button className="primary wide" onClick={() => setNotice(game.activeEvent === 'phone-whisper' ? 'Звонок ещё не закончился. Решение нужно принять в появившемся окне.' : 'Гудок обрывается. На линии никого нет.')}>Проверить линию</button></div><p className="phone-footnote">НЕ ОСТАВЛЯЙ ТРУБКУ СНЯТОЙ НА НОЧЬ.</p></section>}
      {screen === 'journal' && <div className="journal-screen">{game.evidence.length > 0 && <section className="evidence-file"><div className="evidence-heading"><span>CASE FILE · ROUTE 9</span><b>НАЙДЕННЫЕ УЛИКИ · {game.evidence.length}</b></div>{game.evidence.map(item=><article className="evidence-item" key={item.id}><small>{item.location}</small><b>{item.title}</b><p>{item.detail}</p></article>)}</section>}<div className="journal">{game.journal.map((e, i) => <article className={e.kind} key={i}><time>{e.time}</time><p>{e.text}</p></article>)}</div></div>}
      {screen === 'plan' && <div className="plan">{['РЕСЕПШЕН|Стойка, книга, телефон','ГОСТЕВЫЕ НОМЕРА|Коридор и восемь комнат','ПРАЧЕЧНАЯ|Служебное помещение','КОМНАТА НАБЛЮДЕНИЯ|Мониторы камер','КОМНАТА ВЛАДЕЛЬЦА|Личные вещи прежнего хозяина','ПАРКОВКА|Въезд с трассы 9'].map((v, i) => <button key={v} className="plan-place" onClick={()=>{if(i===0)setScreen('desk');else if(i===1)setScreen('rooms');else if(i===3)setScreen('cameras');else if(i===5)setScreen('parking');else setNotice('Эта локация появится в следующем этапе разработки.')}}><b>0{i+1}</b><strong>{v.split('|')[0]}</strong><small>{v.split('|')[1]}</small></button>)}</div>}
      {['phone','journal','plan','cameras'].includes(screen) && <WorldExits screen={screen} onNavigate={(target) => { setScreen(target); setModal(null); setNotice(''); }}/>}
      <div className="shift"><div><b>{game.night ? 'НОЧНАЯ СМЕНА' : 'ВЕЧЕРНЯЯ СМЕНА'}</b><small>{game.night ? 'До рассвета' : 'До закрытия мотеля'}</small></div><button className="primary" disabled={game.night && (game.nightMinute < 29 * 60 + 59 || !!game.activeEvent)} onClick={nextShift}>{game.night ? <Sun size={16}/> : <Moon size={16}/>} {game.night ? (game.nightMinute < 29 * 60 + 59 ? 'Дождаться рассвета' : 'Закончить смену') : 'Закончить день'}</button></div>
    </section>
    {notice && <button className="toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
    {modal && <div className="backdrop" onClick={closeModal}><div className="modal" onClick={e => e.stopPropagation()}><button className="close" onClick={closeModal}><X/></button>
      {modal === 'saves' && <div className="save-manager"><small className="eyebrow">LOCAL STORAGE · ROUTE 9</small><h2>Сохранения</h2><p>Автосохранение работает отдельно. Здесь можно хранить три ручные точки прогресса и загружать любую из них.</p><div className="save-slots">{saveSlots.map((slot,index)=><article className="save-slot" key={index}><div className="save-slot-info"><b>СЛОТ 0{index+1}</b><small>{slot ? new Date(slot.savedAt).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : 'ПУСТО'}</small>{slot && <small>ДЕНЬ {slot.state.day} · {slot.state.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ${slot.state.money}</small>}</div><div className="save-slot-actions"><button onClick={()=>saveToSlot(index+1)}>Сохранить</button><button disabled={!slot} onClick={()=>loadFromSlot(index+1)}>Загрузить</button></div></article>)}</div></div>}
      {modal === 'guest' && game.guest && <div className="guest-dialog"><div className="guest-dialog-portrait"><img src={game.guest.id === 'bell' ? (game.flags.includes('guest-bell-exposed') || game.inspected || game.docs ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : game.guest.id === 'miller' ? (game.inspected || game.docs ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : (game.inspected || game.docs ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} className={game.inspected || game.docs || game.flags.includes('guest-bell-exposed') ? 'wary' : 'neutral'} alt={game.guest.name} /></div><div className="guest-dialog-content"><small className="eyebrow">РЕГИСТРАЦИЯ · НОМЕР {game.guest.room}</small><h2>{game.guest.name}</h2><p>{game.guest.detail}</p><blockquote>«{guestGreeting(game, game.guest)}»</blockquote>{game.guestMemory[game.guest.id] && <p className="note">Повторный визит · {game.guestMemory[game.guest.id].visits} · {game.guestMemory[game.guest.id].lastOutcome === 'refused' ? 'В прошлый раз ему отказали' : 'В прошлый раз его заселили'}</p>}<div className="document"><FileText/><span><b>Документ</b><small>{game.docs ? game.guest.document : 'Документ ещё не проверен'}</small></span><button onClick={checkDocs}>Проверить</button></div>{game.docs && <div className="document-assessment"><small>РЕЗУЛЬТАТ ПРОВЕРКИ</small><p>{guestDocumentAssessment(game.guest)}</p>{game.guest.id === 'bell' && !game.flags.includes('guest-bell-exposed') && <button className="warning-choice" onClick={confront}>Предъявить несоответствие</button>}{game.guest.id === 'bell' && game.flags.includes('guest-bell-exposed') && <p className="note">Белл отрицает, что выдавал эту бумагу за удостоверение.</p>}</div>}{game.inspected && <p className="note">Ты внимательно осмотрел гостя. Некоторые детали не сходятся.</p>}<div className="modal-actions"><button onClick={inspect}>Осмотреть</button><button onClick={refuse}>Отказать</button><button className="primary" onClick={accept}>Заселить</button></div></div></div>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">НОЧНОЕ СОБЫТИЕ · {time}</small><h2>{game.activeEvent === 'phone-whisper' ? 'Голос на линии' : game.activeEvent === 'room-knock' ? 'Стук из номера' : 'Кто-то на парковке'}</h2><div className="figure">{game.activeEvent === 'phone-whisper' ? 'INCOMING CALL' : game.activeEvent === 'room-knock' ? 'ROOM 04 · 3 KNOCKS' : 'CAM 01 · NO SIGNAL'}</div><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит сам по себе. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».' : game.activeEvent === 'room-knock' ? (game.flags.includes('guest-bell-admitted') ? 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' : 'Из занятого номера доносится три коротких удара. В книге регистрации никто не отмечал ночных посетителей.') : game.flags.includes('followed-warning') ? 'На записи человек стоит спиной к мотелю. Он не приближается к дверям и не двигается. Ты понимаешь, что предупреждение было не пустыми словами.' : game.flags.includes('guest-bell-refused') ? 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' : 'На записи стоит человек лицом к камере. Лица не разобрать. Когда ты выглядываешь в окно, там никого нет.'}</p>{game.activeEvent === 'phone-whisper' ? <div className="phone-event-actions"><button onClick={() => { setGame(g => resolvePhoneWhisper(g, 'answer')); setModal(null); setScreen('phone'); }}>Поднять трубку</button><button className="primary" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'ignore')); setModal(null); }}>Не отвечать</button>{(game.inventory.some(item => item.id === 'warning-card' && !item.usedAt) || game.flags.includes('warning-card-prepared')) && <button className="warning-choice" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'follow-note')); setModal(null); }}>Вспомнить предупреждение</button>}</div> : <button className="primary wide" onClick={() => { setGame(g => resolveNightEvent(g)); setModal(null); setScreen('journal'); }}>Закрыть запись</button>}</>}
    </div></div>}
  </main>;
}
 + request.cost + '.' : '') : 'Ты отказал в просьбе. Гость это запомнит.');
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
    }
  };
  const triggerEvent = () => {
    const result = advanceNightTime(game, 20);
    setGame(result.state);
    if (result.event) setModal('event');
    else setNotice('На записи ничего необычного. Время: ' + formatNightTime(result.state.nightMinute) + '.');
  };
  const handleRoom = (id: string, status: string) => {
    if (status === 'dirty') {
      if (game.money < 6) {
        setNotice('Недостаточно денег на уборку. Нужно $6, сейчас у мотеля 
  const enterRoom = (id: string) => { setGame(g => timed(g, 5)); setSelectedRoom(id); setScreen('guest-room'); setNotice(''); };
  const locationTitles: Record<string,string> = {
    desk:'Ресепшен', rooms:'Гостевой коридор', 'guest-room':'Номер '+selectedRoom,
    parking:'Парковка', cameras:'Комната наблюдения', phone:'Телефон', journal:'Книга регистрации'
  };

  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="mark">M</span><div><b>THE MOTEL</b><small>ROUTE 9 · PENNSYLVANIA</small></div></div><div className="topbar-tools"><AmbientAudio night={game.night} phoneRinging={game.activeEvent === 'phone-whisper'} cameraInterference={screen === 'cameras' && game.night && ((game.nightMinute >= 23 * 60 + 50 && game.nightMinute < 23 * 60 + 55) || (game.nightMinute >= 24 * 60 + 40 && game.nightMinute < 25 * 60) || (game.nightMinute >= 27 * 60 + 40 && game.nightMinute < 27 * 60 + 50))}/><div className="status"><span><Wallet size={14}/> ${game.money}</span><span>{time}</span><small>{game.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ДЕНЬ {game.day}</small></div></div></header>
    <section className="content"><div className="heading"><div><small>{game.night ? 'НОЧНАЯ СМЕНА' : 'СЕМЕЙНЫЙ МОТЕЛЬ · СМЕНА'}</small><h1>{locationTitles[screen] ?? 'THE MOTEL'}</h1></div><button className="icon" onClick={save} aria-label="Сохранить"><Save size={17}/></button></div>
      {screen === 'desk' && <><LobbyScene time={time} night={game.night} hasGuest={!!game.guest} guestId={game.guest?.id ?? null} guestMood={game.guest?.id === 'bell' && game.flags.includes('guest-bell-exposed') ? 'guarded' : game.guest && (game.inspected || game.docs) ? 'wary' : 'neutral'} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onGuest={() => game.guest ? setModal('guest') : setNotice('У стойки никого нет. В мотеле тихо.')} onPhone={() => { setScreen('phone'); setModal(null); }} onBook={() => setScreen('journal')}/><div className="scene-caption"><span className="live-dot"/>{game.guest ? 'ГОСТЬ ОЖИДАЕТ У СТОЙКИ · НАЖМИ, ЧТОБЫ ПОГОВОРИТЬ' : 'МОТЕЛЬ · НИКОГО У СТОЙКИ'}</div></>}
      {screen === 'rooms' && <CorridorScene game={game} onEnter={enterRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}}/>}
      {screen === 'guest-room' && <GuestRoomScene game={game} roomId={selectedRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}} onClean={()=>{handleRoom(selectedRoom,'dirty');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {screen === 'parking' && <ParkingScene game={game} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {['guest-room','parking'].includes(screen) && <div className="inventory-overlay"><div className="inventory-label"><span>ИНВЕНТАРЬ</span><small>{game.inventory.filter(item=>!item.usedAt).length} ПРЕДМ.</small></div><div className="inventory-slots">{game.inventory.length === 0 ? <span className="inventory-empty">Пока пусто</span> : game.inventory.map(item=><button key={item.id} className={'inventory-item'+(item.usedAt?' used':'')+(selectedInventoryId===item.id?' active':'')} disabled={!!item.usedAt} onClick={()=>setSelectedInventoryId(selectedInventoryId===item.id?null:item.id)}><b>{item.title}</b><small>{item.usedAt?'ИСПОЛЬЗОВАНО':selectedInventoryId===item.id?'ВЫБРАНО':'ВЫБРАТЬ'}</small></button>)}</div>{selectedInventoryItem && <p className="inventory-hint">{selectedInventoryItem.detail} Коснись объекта и выбери «Применить».</p>}</div>}
       {screen === 'cameras' && <CameraRoom game={game} time={time} onAdvance={triggerEvent} onNotice={setNotice} onInspect={(cameraId)=>setGame(g=>inspectCamera(g,cameraId))} onRecord={()=>setGame(g=>recordCameraFigure(g))}/>}
      {screen === 'phone' && <section className="phone-room"><div className="phone-heading"><small>МЕЖДУГОРОДНЯЯ ЛИНИЯ · 01</small><span className={game.activeEvent === 'phone-whisper' ? 'phone-led ringing' : 'phone-led'}>{game.activeEvent === 'phone-whisper' ? 'INCOMING' : 'STANDBY'}</span></div><div className="phone-table"><div className="phone-shadow"/><div className="phone-handset"><i/><b/><i/></div><div className="phone-base"><div className="phone-speaker"/><div className="phone-dial"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>*</span><span>0</span><span>#</span></div><div className="phone-label">BELL SYSTEM · 1989</div></div></div><div className="phone-status"><b>{game.activeEvent === 'phone-whisper' ? 'ЛИНИЯ ЗАНЯТА' : 'НЕТ ВХОДЯЩИХ ЗВОНКОВ'}</b><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит, хотя никто не набирал номер. Трубка слегка дрожит на рычаге.' : 'В трубке слышен ровный гудок. На корпусе пожелтела наклейка с номером мотеля.'}</p><button className="primary wide" onClick={() => setNotice(game.activeEvent === 'phone-whisper' ? 'Звонок ещё не закончился. Решение нужно принять в появившемся окне.' : 'Гудок обрывается. На линии никого нет.')}>Проверить линию</button></div><p className="phone-footnote">НЕ ОСТАВЛЯЙ ТРУБКУ СНЯТОЙ НА НОЧЬ.</p></section>}
      {screen === 'journal' && <div className="journal-screen">{game.evidence.length > 0 && <section className="evidence-file"><div className="evidence-heading"><span>CASE FILE · ROUTE 9</span><b>НАЙДЕННЫЕ УЛИКИ · {game.evidence.length}</b></div>{game.evidence.map(item=><article className="evidence-item" key={item.id}><small>{item.location}</small><b>{item.title}</b><p>{item.detail}</p></article>)}</section>}<div className="journal">{game.journal.map((e, i) => <article className={e.kind} key={i}><time>{e.time}</time><p>{e.text}</p></article>)}</div></div>}
      {screen === 'plan' && <div className="plan">{['РЕСЕПШЕН|Стойка, книга, телефон','ГОСТЕВЫЕ НОМЕРА|Коридор и восемь комнат','ПРАЧЕЧНАЯ|Служебное помещение','КОМНАТА НАБЛЮДЕНИЯ|Мониторы камер','КОМНАТА ВЛАДЕЛЬЦА|Личные вещи прежнего хозяина','ПАРКОВКА|Въезд с трассы 9'].map((v, i) => <button key={v} className="plan-place" onClick={()=>{if(i===0)setScreen('desk');else if(i===1)setScreen('rooms');else if(i===3)setScreen('cameras');else if(i===5)setScreen('parking');else setNotice('Эта локация появится в следующем этапе разработки.')}}><b>0{i+1}</b><strong>{v.split('|')[0]}</strong><small>{v.split('|')[1]}</small></button>)}</div>}
      {['phone','journal','plan','cameras'].includes(screen) && <WorldExits screen={screen} onNavigate={(target) => { setScreen(target); setModal(null); setNotice(''); }}/>}
      <div className="shift"><div><b>{game.night ? 'НОЧНАЯ СМЕНА' : 'ВЕЧЕРНЯЯ СМЕНА'}</b><small>{game.night ? 'До рассвета' : 'До закрытия мотеля'}</small></div><button className="primary" disabled={game.night && (game.nightMinute < 29 * 60 + 59 || !!game.activeEvent)} onClick={nextShift}>{game.night ? <Sun size={16}/> : <Moon size={16}/>} {game.night ? (game.nightMinute < 29 * 60 + 59 ? 'Дождаться рассвета' : 'Закончить смену') : 'Закончить день'}</button></div>
    </section>
    {notice && <button className="toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
    {modal && <div className="backdrop" onClick={closeModal}><div className="modal" onClick={e => e.stopPropagation()}><button className="close" onClick={closeModal}><X/></button>
      {modal === 'saves' && <div className="save-manager"><small className="eyebrow">LOCAL STORAGE · ROUTE 9</small><h2>Сохранения</h2><p>Автосохранение работает отдельно. Здесь можно хранить три ручные точки прогресса и загружать любую из них.</p><div className="save-slots">{saveSlots.map((slot,index)=><article className="save-slot" key={index}><div className="save-slot-info"><b>СЛОТ 0{index+1}</b><small>{slot ? new Date(slot.savedAt).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : 'ПУСТО'}</small>{slot && <small>ДЕНЬ {slot.state.day} · {slot.state.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ${slot.state.money}</small>}</div><div className="save-slot-actions"><button onClick={()=>saveToSlot(index+1)}>Сохранить</button><button disabled={!slot} onClick={()=>loadFromSlot(index+1)}>Загрузить</button></div></article>)}</div></div>}
      {modal === 'guest' && game.guest && <div className="guest-dialog"><div className="guest-dialog-portrait"><img src={game.guest.id === 'bell' ? (game.flags.includes('guest-bell-exposed') || game.inspected || game.docs ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : game.guest.id === 'miller' ? (game.inspected || game.docs ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : (game.inspected || game.docs ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} className={game.inspected || game.docs || game.flags.includes('guest-bell-exposed') ? 'wary' : 'neutral'} alt={game.guest.name} /></div><div className="guest-dialog-content"><small className="eyebrow">РЕГИСТРАЦИЯ · НОМЕР {game.guest.room}</small><h2>{game.guest.name}</h2><p>{game.guest.detail}</p><blockquote>«{guestGreeting(game, game.guest)}»</blockquote>{game.guestMemory[game.guest.id] && <p className="note">Повторный визит · {game.guestMemory[game.guest.id].visits} · {game.guestMemory[game.guest.id].lastOutcome === 'refused' ? 'В прошлый раз ему отказали' : 'В прошлый раз его заселили'}</p>}<div className="document"><FileText/><span><b>Документ</b><small>{game.docs ? game.guest.document : 'Документ ещё не проверен'}</small></span><button onClick={checkDocs}>Проверить</button></div>{game.docs && <div className="document-assessment"><small>РЕЗУЛЬТАТ ПРОВЕРКИ</small><p>{guestDocumentAssessment(game.guest)}</p>{game.guest.id === 'bell' && !game.flags.includes('guest-bell-exposed') && <button className="warning-choice" onClick={confront}>Предъявить несоответствие</button>}{game.guest.id === 'bell' && game.flags.includes('guest-bell-exposed') && <p className="note">Белл отрицает, что выдавал эту бумагу за удостоверение.</p>}</div>}{game.inspected && <p className="note">Ты внимательно осмотрел гостя. Некоторые детали не сходятся.</p>}<div className="modal-actions"><button onClick={inspect}>Осмотреть</button><button onClick={refuse}>Отказать</button><button className="primary" onClick={accept}>Заселить</button></div></div></div>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">НОЧНОЕ СОБЫТИЕ · {time}</small><h2>{game.activeEvent === 'phone-whisper' ? 'Голос на линии' : game.activeEvent === 'room-knock' ? 'Стук из номера' : 'Кто-то на парковке'}</h2><div className="figure">{game.activeEvent === 'phone-whisper' ? 'INCOMING CALL' : game.activeEvent === 'room-knock' ? 'ROOM 04 · 3 KNOCKS' : 'CAM 01 · NO SIGNAL'}</div><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит сам по себе. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».' : game.activeEvent === 'room-knock' ? (game.flags.includes('guest-bell-admitted') ? 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' : 'Из занятого номера доносится три коротких удара. В книге регистрации никто не отмечал ночных посетителей.') : game.flags.includes('followed-warning') ? 'На записи человек стоит спиной к мотелю. Он не приближается к дверям и не двигается. Ты понимаешь, что предупреждение было не пустыми словами.' : game.flags.includes('guest-bell-refused') ? 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' : 'На записи стоит человек лицом к камере. Лица не разобрать. Когда ты выглядываешь в окно, там никого нет.'}</p>{game.activeEvent === 'phone-whisper' ? <div className="phone-event-actions"><button onClick={() => { setGame(g => resolvePhoneWhisper(g, 'answer')); setModal(null); setScreen('phone'); }}>Поднять трубку</button><button className="primary" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'ignore')); setModal(null); }}>Не отвечать</button>{(game.inventory.some(item => item.id === 'warning-card' && !item.usedAt) || game.flags.includes('warning-card-prepared')) && <button className="warning-choice" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'follow-note')); setModal(null); }}>Вспомнить предупреждение</button>}</div> : <button className="primary wide" onClick={() => { setGame(g => resolveNightEvent(g)); setModal(null); setScreen('journal'); }}>Закрыть запись</button>}</>}
    </div></div>}
  </main>;
}
 + game.money + '.');
        return;
      }
      setGame(g => timed(cleanRoom(g, id), 10));
      log('Убран номер ' + id + '. Расходы на уборку: $6. Номер снова готов к заселению.', 'good');
      setNotice('Номер ' + id + ' убран. Из кассы списано $6.');
    } else {
      setNotice('Номер ' + id + ': ' + (status === 'free' ? 'свободен' : 'гость внутри'));
    }
  };
  const enterRoom = (id: string) => { setGame(g => timed(g, 5)); setSelectedRoom(id); setScreen('guest-room'); setNotice(''); };
  const locationTitles: Record<string,string> = {
    desk:'Ресепшен', rooms:'Гостевой коридор', 'guest-room':'Номер '+selectedRoom,
    parking:'Парковка', cameras:'Комната наблюдения', phone:'Телефон', journal:'Книга регистрации'
  };

  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="mark">M</span><div><b>THE MOTEL</b><small>ROUTE 9 · PENNSYLVANIA</small></div></div><div className="topbar-tools"><AmbientAudio night={game.night} phoneRinging={game.activeEvent === 'phone-whisper'} cameraInterference={screen === 'cameras' && game.night && ((game.nightMinute >= 23 * 60 + 50 && game.nightMinute < 23 * 60 + 55) || (game.nightMinute >= 24 * 60 + 40 && game.nightMinute < 25 * 60) || (game.nightMinute >= 27 * 60 + 40 && game.nightMinute < 27 * 60 + 50))}/><div className="status"><span><Wallet size={14}/> ${game.money}</span><span>{time}</span><small>{game.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ДЕНЬ {game.day}</small></div></div></header>
    <section className="content"><div className="heading"><div><small>{game.night ? 'НОЧНАЯ СМЕНА' : 'СЕМЕЙНЫЙ МОТЕЛЬ · СМЕНА'}</small><h1>{locationTitles[screen] ?? 'THE MOTEL'}</h1></div><button className="icon" onClick={save} aria-label="Сохранить"><Save size={17}/></button></div>
      {screen === 'desk' && <><LobbyScene time={time} night={game.night} hasGuest={!!game.guest} guestId={game.guest?.id ?? null} guestMood={game.guest?.id === 'bell' && game.flags.includes('guest-bell-exposed') ? 'guarded' : game.guest && (game.inspected || game.docs) ? 'wary' : 'neutral'} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onGuest={() => game.guest ? setModal('guest') : setNotice('У стойки никого нет. В мотеле тихо.')} onPhone={() => { setScreen('phone'); setModal(null); }} onBook={() => setScreen('journal')}/><div className="scene-caption"><span className="live-dot"/>{game.guest ? 'ГОСТЬ ОЖИДАЕТ У СТОЙКИ · НАЖМИ, ЧТОБЫ ПОГОВОРИТЬ' : 'МОТЕЛЬ · НИКОГО У СТОЙКИ'}</div></>}
      {screen === 'rooms' && <CorridorScene game={game} onEnter={enterRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}}/>}
      {screen === 'guest-room' && <GuestRoomScene game={game} roomId={selectedRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}} onClean={()=>{handleRoom(selectedRoom,'dirty');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {screen === 'parking' && <ParkingScene game={game} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {['guest-room','parking'].includes(screen) && <div className="inventory-overlay"><div className="inventory-label"><span>ИНВЕНТАРЬ</span><small>{game.inventory.filter(item=>!item.usedAt).length} ПРЕДМ.</small></div><div className="inventory-slots">{game.inventory.length === 0 ? <span className="inventory-empty">Пока пусто</span> : game.inventory.map(item=><button key={item.id} className={'inventory-item'+(item.usedAt?' used':'')+(selectedInventoryId===item.id?' active':'')} disabled={!!item.usedAt} onClick={()=>setSelectedInventoryId(selectedInventoryId===item.id?null:item.id)}><b>{item.title}</b><small>{item.usedAt?'ИСПОЛЬЗОВАНО':selectedInventoryId===item.id?'ВЫБРАНО':'ВЫБРАТЬ'}</small></button>)}</div>{selectedInventoryItem && <p className="inventory-hint">{selectedInventoryItem.detail} Коснись объекта и выбери «Применить».</p>}</div>}
       {screen === 'cameras' && <CameraRoom game={game} time={time} onAdvance={triggerEvent} onNotice={setNotice} onInspect={(cameraId)=>setGame(g=>inspectCamera(g,cameraId))} onRecord={()=>setGame(g=>recordCameraFigure(g))}/>}
      {screen === 'phone' && <section className="phone-room"><div className="phone-heading"><small>МЕЖДУГОРОДНЯЯ ЛИНИЯ · 01</small><span className={game.activeEvent === 'phone-whisper' ? 'phone-led ringing' : 'phone-led'}>{game.activeEvent === 'phone-whisper' ? 'INCOMING' : 'STANDBY'}</span></div><div className="phone-table"><div className="phone-shadow"/><div className="phone-handset"><i/><b/><i/></div><div className="phone-base"><div className="phone-speaker"/><div className="phone-dial"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>*</span><span>0</span><span>#</span></div><div className="phone-label">BELL SYSTEM · 1989</div></div></div><div className="phone-status"><b>{game.activeEvent === 'phone-whisper' ? 'ЛИНИЯ ЗАНЯТА' : 'НЕТ ВХОДЯЩИХ ЗВОНКОВ'}</b><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит, хотя никто не набирал номер. Трубка слегка дрожит на рычаге.' : 'В трубке слышен ровный гудок. На корпусе пожелтела наклейка с номером мотеля.'}</p><button className="primary wide" onClick={() => setNotice(game.activeEvent === 'phone-whisper' ? 'Звонок ещё не закончился. Решение нужно принять в появившемся окне.' : 'Гудок обрывается. На линии никого нет.')}>Проверить линию</button></div><p className="phone-footnote">НЕ ОСТАВЛЯЙ ТРУБКУ СНЯТОЙ НА НОЧЬ.</p></section>}
      {screen === 'journal' && <div className="journal-screen">{game.evidence.length > 0 && <section className="evidence-file"><div className="evidence-heading"><span>CASE FILE · ROUTE 9</span><b>НАЙДЕННЫЕ УЛИКИ · {game.evidence.length}</b></div>{game.evidence.map(item=><article className="evidence-item" key={item.id}><small>{item.location}</small><b>{item.title}</b><p>{item.detail}</p></article>)}</section>}<div className="journal">{game.journal.map((e, i) => <article className={e.kind} key={i}><time>{e.time}</time><p>{e.text}</p></article>)}</div></div>}
      {screen === 'plan' && <div className="plan">{['РЕСЕПШЕН|Стойка, книга, телефон','ГОСТЕВЫЕ НОМЕРА|Коридор и восемь комнат','ПРАЧЕЧНАЯ|Служебное помещение','КОМНАТА НАБЛЮДЕНИЯ|Мониторы камер','КОМНАТА ВЛАДЕЛЬЦА|Личные вещи прежнего хозяина','ПАРКОВКА|Въезд с трассы 9'].map((v, i) => <button key={v} className="plan-place" onClick={()=>{if(i===0)setScreen('desk');else if(i===1)setScreen('rooms');else if(i===3)setScreen('cameras');else if(i===5)setScreen('parking');else setNotice('Эта локация появится в следующем этапе разработки.')}}><b>0{i+1}</b><strong>{v.split('|')[0]}</strong><small>{v.split('|')[1]}</small></button>)}</div>}
      {['phone','journal','plan','cameras'].includes(screen) && <WorldExits screen={screen} onNavigate={(target) => { setScreen(target); setModal(null); setNotice(''); }}/>}
      <div className="shift"><div><b>{game.night ? 'НОЧНАЯ СМЕНА' : 'ВЕЧЕРНЯЯ СМЕНА'}</b><small>{game.night ? 'До рассвета' : 'До закрытия мотеля'}</small></div><button className="primary" disabled={game.night && (game.nightMinute < 29 * 60 + 59 || !!game.activeEvent)} onClick={nextShift}>{game.night ? <Sun size={16}/> : <Moon size={16}/>} {game.night ? (game.nightMinute < 29 * 60 + 59 ? 'Дождаться рассвета' : 'Закончить смену') : 'Закончить день'}</button></div>
    </section>
    {notice && <button className="toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
    {modal && <div className="backdrop" onClick={closeModal}><div className="modal" onClick={e => e.stopPropagation()}><button className="close" onClick={closeModal}><X/></button>
      {modal === 'saves' && <div className="save-manager"><small className="eyebrow">LOCAL STORAGE · ROUTE 9</small><h2>Сохранения</h2><p>Автосохранение работает отдельно. Здесь можно хранить три ручные точки прогресса и загружать любую из них.</p><div className="save-slots">{saveSlots.map((slot,index)=><article className="save-slot" key={index}><div className="save-slot-info"><b>СЛОТ 0{index+1}</b><small>{slot ? new Date(slot.savedAt).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : 'ПУСТО'}</small>{slot && <small>ДЕНЬ {slot.state.day} · {slot.state.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ${slot.state.money}</small>}</div><div className="save-slot-actions"><button onClick={()=>saveToSlot(index+1)}>Сохранить</button><button disabled={!slot} onClick={()=>loadFromSlot(index+1)}>Загрузить</button></div></article>)}</div></div>}
      {modal === 'guest' && game.guest && <div className="guest-dialog"><div className="guest-dialog-portrait"><img src={game.guest.id === 'bell' ? (game.flags.includes('guest-bell-exposed') || game.inspected || game.docs ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : game.guest.id === 'miller' ? (game.inspected || game.docs ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : (game.inspected || game.docs ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} className={game.inspected || game.docs || game.flags.includes('guest-bell-exposed') ? 'wary' : 'neutral'} alt={game.guest.name} /></div><div className="guest-dialog-content"><small className="eyebrow">РЕГИСТРАЦИЯ · НОМЕР {game.guest.room}</small><h2>{game.guest.name}</h2><p>{game.guest.detail}</p><blockquote>«{guestGreeting(game, game.guest)}»</blockquote>{game.guestMemory[game.guest.id] && <p className="note">Повторный визит · {game.guestMemory[game.guest.id].visits} · {game.guestMemory[game.guest.id].lastOutcome === 'refused' ? 'В прошлый раз ему отказали' : 'В прошлый раз его заселили'}</p>}<div className="document"><FileText/><span><b>Документ</b><small>{game.docs ? game.guest.document : 'Документ ещё не проверен'}</small></span><button onClick={checkDocs}>Проверить</button></div>{game.docs && <div className="document-assessment"><small>РЕЗУЛЬТАТ ПРОВЕРКИ</small><p>{guestDocumentAssessment(game.guest)}</p>{game.guest.id === 'bell' && !game.flags.includes('guest-bell-exposed') && <button className="warning-choice" onClick={confront}>Предъявить несоответствие</button>}{game.guest.id === 'bell' && game.flags.includes('guest-bell-exposed') && <p className="note">Белл отрицает, что выдавал эту бумагу за удостоверение.</p>}</div>}{game.inspected && <p className="note">Ты внимательно осмотрел гостя. Некоторые детали не сходятся.</p>}<div className="modal-actions"><button onClick={inspect}>Осмотреть</button><button onClick={refuse}>Отказать</button><button className="primary" onClick={accept}>Заселить</button></div></div></div>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">НОЧНОЕ СОБЫТИЕ · {time}</small><h2>{game.activeEvent === 'phone-whisper' ? 'Голос на линии' : game.activeEvent === 'room-knock' ? 'Стук из номера' : 'Кто-то на парковке'}</h2><div className="figure">{game.activeEvent === 'phone-whisper' ? 'INCOMING CALL' : game.activeEvent === 'room-knock' ? 'ROOM 04 · 3 KNOCKS' : 'CAM 01 · NO SIGNAL'}</div><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит сам по себе. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».' : game.activeEvent === 'room-knock' ? (game.flags.includes('guest-bell-admitted') ? 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' : 'Из занятого номера доносится три коротких удара. В книге регистрации никто не отмечал ночных посетителей.') : game.flags.includes('followed-warning') ? 'На записи человек стоит спиной к мотелю. Он не приближается к дверям и не двигается. Ты понимаешь, что предупреждение было не пустыми словами.' : game.flags.includes('guest-bell-refused') ? 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' : 'На записи стоит человек лицом к камере. Лица не разобрать. Когда ты выглядываешь в окно, там никого нет.'}</p>{game.activeEvent === 'phone-whisper' ? <div className="phone-event-actions"><button onClick={() => { setGame(g => resolvePhoneWhisper(g, 'answer')); setModal(null); setScreen('phone'); }}>Поднять трубку</button><button className="primary" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'ignore')); setModal(null); }}>Не отвечать</button>{(game.inventory.some(item => item.id === 'warning-card' && !item.usedAt) || game.flags.includes('warning-card-prepared')) && <button className="warning-choice" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'follow-note')); setModal(null); }}>Вспомнить предупреждение</button>}</div> : <button className="primary wide" onClick={() => { setGame(g => resolveNightEvent(g)); setModal(null); setScreen('journal'); }}>Закрыть запись</button>}</>}
    </div></div>}
  </main>;
}
+request.cost : 'Пообещать'}</button></div>}</section>; })()}{game.inspected && <p className="note">Ты внимательно осмотрел гостя. Некоторые детали не сходятся.</p>}<div className="modal-actions"><button onClick={inspect}>Осмотреть</button><button onClick={refuse}>Отказать</button><button className="primary" onClick={accept}>Заселить</button></div></div></div>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">НОЧНОЕ СОБЫТИЕ · {time}</small><h2>{game.activeEvent === 'phone-whisper' ? 'Голос на линии' : game.activeEvent === 'room-knock' ? 'Стук из номера' : 'Кто-то на парковке'}</h2><div className="figure">{game.activeEvent === 'phone-whisper' ? 'INCOMING CALL' : game.activeEvent === 'room-knock' ? 'ROOM 04 · 3 KNOCKS' : 'CAM 01 · NO SIGNAL'}</div><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит сам по себе. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».' : game.activeEvent === 'room-knock' ? (game.flags.includes('guest-bell-admitted') ? 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' : 'Из занятого номера доносится три коротких удара. В книге регистрации никто не отмечал ночных посетителей.') : game.flags.includes('followed-warning') ? 'На записи человек стоит спиной к мотелю. Он не приближается к дверям и не двигается. Ты понимаешь, что предупреждение было не пустыми словами.' : game.flags.includes('guest-bell-refused') ? 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' : 'На записи стоит человек лицом к камере. Лица не разобрать. Когда ты выглядываешь в окно, там никого нет.'}</p>{game.activeEvent === 'phone-whisper' ? <div className="phone-event-actions"><button onClick={() => { setGame(g => resolvePhoneWhisper(g, 'answer')); setModal(null); setScreen('phone'); }}>Поднять трубку</button><button className="primary" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'ignore')); setModal(null); }}>Не отвечать</button>{(game.inventory.some(item => item.id === 'warning-card' && !item.usedAt) || game.flags.includes('warning-card-prepared')) && <button className="warning-choice" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'follow-note')); setModal(null); }}>Вспомнить предупреждение</button>}</div> : <button className="primary wide" onClick={() => { setGame(g => resolveNightEvent(g)); setModal(null); setScreen('journal'); }}>Закрыть запись</button>}</>}
    </div></div>}
  </main>;
}
 + game.money + '.');
        return;
      }
      setGame(g => timed(cleanRoom(g, id), 10));
      log('Убран номер ' + id + '. Расходы на уборку: $6. Номер снова готов к заселению.', 'good');
      setNotice('Номер ' + id + ' убран. Из кассы списано $6.');
    } else {
      setNotice('Номер ' + id + ': ' + (status === 'free' ? 'свободен' : 'гость внутри'));
    }
  };
  const enterRoom = (id: string) => { setGame(g => timed(g, 5)); setSelectedRoom(id); setScreen('guest-room'); setNotice(''); };
  const locationTitles: Record<string,string> = {
    desk:'Ресепшен', rooms:'Гостевой коридор', 'guest-room':'Номер '+selectedRoom,
    parking:'Парковка', cameras:'Комната наблюдения', phone:'Телефон', journal:'Книга регистрации'
  };

  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="mark">M</span><div><b>THE MOTEL</b><small>ROUTE 9 · PENNSYLVANIA</small></div></div><div className="topbar-tools"><AmbientAudio night={game.night} phoneRinging={game.activeEvent === 'phone-whisper'} cameraInterference={screen === 'cameras' && game.night && ((game.nightMinute >= 23 * 60 + 50 && game.nightMinute < 23 * 60 + 55) || (game.nightMinute >= 24 * 60 + 40 && game.nightMinute < 25 * 60) || (game.nightMinute >= 27 * 60 + 40 && game.nightMinute < 27 * 60 + 50))}/><div className="status"><span><Wallet size={14}/> ${game.money}</span><span>{time}</span><small>{game.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ДЕНЬ {game.day}</small></div></div></header>
    <section className="content"><div className="heading"><div><small>{game.night ? 'НОЧНАЯ СМЕНА' : 'СЕМЕЙНЫЙ МОТЕЛЬ · СМЕНА'}</small><h1>{locationTitles[screen] ?? 'THE MOTEL'}</h1></div><button className="icon" onClick={save} aria-label="Сохранить"><Save size={17}/></button></div>
      {screen === 'desk' && <><LobbyScene time={time} night={game.night} hasGuest={!!game.guest} guestId={game.guest?.id ?? null} guestMood={game.guest?.id === 'bell' && game.flags.includes('guest-bell-exposed') ? 'guarded' : game.guest && (game.inspected || game.docs) ? 'wary' : 'neutral'} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onGuest={() => game.guest ? setModal('guest') : setNotice('У стойки никого нет. В мотеле тихо.')} onPhone={() => { setScreen('phone'); setModal(null); }} onBook={() => setScreen('journal')}/><div className="scene-caption"><span className="live-dot"/>{game.guest ? 'ГОСТЬ ОЖИДАЕТ У СТОЙКИ · НАЖМИ, ЧТОБЫ ПОГОВОРИТЬ' : 'МОТЕЛЬ · НИКОГО У СТОЙКИ'}</div></>}
      {screen === 'rooms' && <CorridorScene game={game} onEnter={enterRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}}/>}
      {screen === 'guest-room' && <GuestRoomScene game={game} roomId={selectedRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}} onClean={()=>{handleRoom(selectedRoom,'dirty');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {screen === 'parking' && <ParkingScene game={game} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {['guest-room','parking'].includes(screen) && <div className="inventory-overlay"><div className="inventory-label"><span>ИНВЕНТАРЬ</span><small>{game.inventory.filter(item=>!item.usedAt).length} ПРЕДМ.</small></div><div className="inventory-slots">{game.inventory.length === 0 ? <span className="inventory-empty">Пока пусто</span> : game.inventory.map(item=><button key={item.id} className={'inventory-item'+(item.usedAt?' used':'')+(selectedInventoryId===item.id?' active':'')} disabled={!!item.usedAt} onClick={()=>setSelectedInventoryId(selectedInventoryId===item.id?null:item.id)}><b>{item.title}</b><small>{item.usedAt?'ИСПОЛЬЗОВАНО':selectedInventoryId===item.id?'ВЫБРАНО':'ВЫБРАТЬ'}</small></button>)}</div>{selectedInventoryItem && <p className="inventory-hint">{selectedInventoryItem.detail} Коснись объекта и выбери «Применить».</p>}</div>}
       {screen === 'cameras' && <CameraRoom game={game} time={time} onAdvance={triggerEvent} onNotice={setNotice} onInspect={(cameraId)=>setGame(g=>inspectCamera(g,cameraId))} onRecord={()=>setGame(g=>recordCameraFigure(g))}/>}
      {screen === 'phone' && <section className="phone-room"><div className="phone-heading"><small>МЕЖДУГОРОДНЯЯ ЛИНИЯ · 01</small><span className={game.activeEvent === 'phone-whisper' ? 'phone-led ringing' : 'phone-led'}>{game.activeEvent === 'phone-whisper' ? 'INCOMING' : 'STANDBY'}</span></div><div className="phone-table"><div className="phone-shadow"/><div className="phone-handset"><i/><b/><i/></div><div className="phone-base"><div className="phone-speaker"/><div className="phone-dial"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>*</span><span>0</span><span>#</span></div><div className="phone-label">BELL SYSTEM · 1989</div></div></div><div className="phone-status"><b>{game.activeEvent === 'phone-whisper' ? 'ЛИНИЯ ЗАНЯТА' : 'НЕТ ВХОДЯЩИХ ЗВОНКОВ'}</b><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит, хотя никто не набирал номер. Трубка слегка дрожит на рычаге.' : 'В трубке слышен ровный гудок. На корпусе пожелтела наклейка с номером мотеля.'}</p><button className="primary wide" onClick={() => setNotice(game.activeEvent === 'phone-whisper' ? 'Звонок ещё не закончился. Решение нужно принять в появившемся окне.' : 'Гудок обрывается. На линии никого нет.')}>Проверить линию</button></div><p className="phone-footnote">НЕ ОСТАВЛЯЙ ТРУБКУ СНЯТОЙ НА НОЧЬ.</p></section>}
      {screen === 'journal' && <div className="journal-screen">{game.evidence.length > 0 && <section className="evidence-file"><div className="evidence-heading"><span>CASE FILE · ROUTE 9</span><b>НАЙДЕННЫЕ УЛИКИ · {game.evidence.length}</b></div>{game.evidence.map(item=><article className="evidence-item" key={item.id}><small>{item.location}</small><b>{item.title}</b><p>{item.detail}</p></article>)}</section>}<div className="journal">{game.journal.map((e, i) => <article className={e.kind} key={i}><time>{e.time}</time><p>{e.text}</p></article>)}</div></div>}
      {screen === 'plan' && <div className="plan">{['РЕСЕПШЕН|Стойка, книга, телефон','ГОСТЕВЫЕ НОМЕРА|Коридор и восемь комнат','ПРАЧЕЧНАЯ|Служебное помещение','КОМНАТА НАБЛЮДЕНИЯ|Мониторы камер','КОМНАТА ВЛАДЕЛЬЦА|Личные вещи прежнего хозяина','ПАРКОВКА|Въезд с трассы 9'].map((v, i) => <button key={v} className="plan-place" onClick={()=>{if(i===0)setScreen('desk');else if(i===1)setScreen('rooms');else if(i===3)setScreen('cameras');else if(i===5)setScreen('parking');else setNotice('Эта локация появится в следующем этапе разработки.')}}><b>0{i+1}</b><strong>{v.split('|')[0]}</strong><small>{v.split('|')[1]}</small></button>)}</div>}
      {['phone','journal','plan','cameras'].includes(screen) && <WorldExits screen={screen} onNavigate={(target) => { setScreen(target); setModal(null); setNotice(''); }}/>}
      <div className="shift"><div><b>{game.night ? 'НОЧНАЯ СМЕНА' : 'ВЕЧЕРНЯЯ СМЕНА'}</b><small>{game.night ? 'До рассвета' : 'До закрытия мотеля'}</small></div><button className="primary" disabled={game.night && (game.nightMinute < 29 * 60 + 59 || !!game.activeEvent)} onClick={nextShift}>{game.night ? <Sun size={16}/> : <Moon size={16}/>} {game.night ? (game.nightMinute < 29 * 60 + 59 ? 'Дождаться рассвета' : 'Закончить смену') : 'Закончить день'}</button></div>
    </section>
    {notice && <button className="toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
    {modal && <div className="backdrop" onClick={closeModal}><div className="modal" onClick={e => e.stopPropagation()}><button className="close" onClick={closeModal}><X/></button>
      {modal === 'saves' && <div className="save-manager"><small className="eyebrow">LOCAL STORAGE · ROUTE 9</small><h2>Сохранения</h2><p>Автосохранение работает отдельно. Здесь можно хранить три ручные точки прогресса и загружать любую из них.</p><div className="save-slots">{saveSlots.map((slot,index)=><article className="save-slot" key={index}><div className="save-slot-info"><b>СЛОТ 0{index+1}</b><small>{slot ? new Date(slot.savedAt).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : 'ПУСТО'}</small>{slot && <small>ДЕНЬ {slot.state.day} · {slot.state.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ${slot.state.money}</small>}</div><div className="save-slot-actions"><button onClick={()=>saveToSlot(index+1)}>Сохранить</button><button disabled={!slot} onClick={()=>loadFromSlot(index+1)}>Загрузить</button></div></article>)}</div></div>}
      {modal === 'guest' && game.guest && <div className="guest-dialog"><div className="guest-dialog-portrait"><img src={game.guest.id === 'bell' ? (game.flags.includes('guest-bell-exposed') || game.inspected || game.docs ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : game.guest.id === 'miller' ? (game.inspected || game.docs ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : (game.inspected || game.docs ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} className={game.inspected || game.docs || game.flags.includes('guest-bell-exposed') ? 'wary' : 'neutral'} alt={game.guest.name} /></div><div className="guest-dialog-content"><small className="eyebrow">РЕГИСТРАЦИЯ · НОМЕР {game.guest.room}</small><h2>{game.guest.name}</h2><p>{game.guest.detail}</p><blockquote>«{guestGreeting(game, game.guest)}»</blockquote>{game.guestMemory[game.guest.id] && <p className="note">Повторный визит · {game.guestMemory[game.guest.id].visits} · {game.guestMemory[game.guest.id].lastOutcome === 'refused' ? 'В прошлый раз ему отказали' : 'В прошлый раз его заселили'}</p>}<div className="document"><FileText/><span><b>Документ</b><small>{game.docs ? game.guest.document : 'Документ ещё не проверен'}</small></span><button onClick={checkDocs}>Проверить</button></div>{game.docs && <div className="document-assessment"><small>РЕЗУЛЬТАТ ПРОВЕРКИ</small><p>{guestDocumentAssessment(game.guest)}</p>{game.guest.id === 'bell' && !game.flags.includes('guest-bell-exposed') && <button className="warning-choice" onClick={confront}>Предъявить несоответствие</button>}{game.guest.id === 'bell' && game.flags.includes('guest-bell-exposed') && <p className="note">Белл отрицает, что выдавал эту бумагу за удостоверение.</p>}</div>}{game.inspected && <p className="note">Ты внимательно осмотрел гостя. Некоторые детали не сходятся.</p>}<div className="modal-actions"><button onClick={inspect}>Осмотреть</button><button onClick={refuse}>Отказать</button><button className="primary" onClick={accept}>Заселить</button></div></div></div>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">НОЧНОЕ СОБЫТИЕ · {time}</small><h2>{game.activeEvent === 'phone-whisper' ? 'Голос на линии' : game.activeEvent === 'room-knock' ? 'Стук из номера' : 'Кто-то на парковке'}</h2><div className="figure">{game.activeEvent === 'phone-whisper' ? 'INCOMING CALL' : game.activeEvent === 'room-knock' ? 'ROOM 04 · 3 KNOCKS' : 'CAM 01 · NO SIGNAL'}</div><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит сам по себе. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».' : game.activeEvent === 'room-knock' ? (game.flags.includes('guest-bell-admitted') ? 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' : 'Из занятого номера доносится три коротких удара. В книге регистрации никто не отмечал ночных посетителей.') : game.flags.includes('followed-warning') ? 'На записи человек стоит спиной к мотелю. Он не приближается к дверям и не двигается. Ты понимаешь, что предупреждение было не пустыми словами.' : game.flags.includes('guest-bell-refused') ? 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' : 'На записи стоит человек лицом к камере. Лица не разобрать. Когда ты выглядываешь в окно, там никого нет.'}</p>{game.activeEvent === 'phone-whisper' ? <div className="phone-event-actions"><button onClick={() => { setGame(g => resolvePhoneWhisper(g, 'answer')); setModal(null); setScreen('phone'); }}>Поднять трубку</button><button className="primary" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'ignore')); setModal(null); }}>Не отвечать</button>{(game.inventory.some(item => item.id === 'warning-card' && !item.usedAt) || game.flags.includes('warning-card-prepared')) && <button className="warning-choice" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'follow-note')); setModal(null); }}>Вспомнить предупреждение</button>}</div> : <button className="primary wide" onClick={() => { setGame(g => resolveNightEvent(g)); setModal(null); setScreen('journal'); }}>Закрыть запись</button>}</>}
    </div></div>}
  </main>;
}
 + request.cost + '.' : '') : 'Ты отказал в просьбе. Гость это запомнит.');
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
    }
  };
  const triggerEvent = () => {
    const result = advanceNightTime(game, 20);
    setGame(result.state);
    if (result.event) setModal('event');
    else setNotice('На записи ничего необычного. Время: ' + formatNightTime(result.state.nightMinute) + '.');
  };
  const handleRoom = (id: string, status: string) => {
    if (status === 'dirty') {
      if (game.money < 6) {
        setNotice('Недостаточно денег на уборку. Нужно $6, сейчас у мотеля 
  const enterRoom = (id: string) => { setGame(g => timed(g, 5)); setSelectedRoom(id); setScreen('guest-room'); setNotice(''); };
  const locationTitles: Record<string,string> = {
    desk:'Ресепшен', rooms:'Гостевой коридор', 'guest-room':'Номер '+selectedRoom,
    parking:'Парковка', cameras:'Комната наблюдения', phone:'Телефон', journal:'Книга регистрации'
  };

  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="mark">M</span><div><b>THE MOTEL</b><small>ROUTE 9 · PENNSYLVANIA</small></div></div><div className="topbar-tools"><AmbientAudio night={game.night} phoneRinging={game.activeEvent === 'phone-whisper'} cameraInterference={screen === 'cameras' && game.night && ((game.nightMinute >= 23 * 60 + 50 && game.nightMinute < 23 * 60 + 55) || (game.nightMinute >= 24 * 60 + 40 && game.nightMinute < 25 * 60) || (game.nightMinute >= 27 * 60 + 40 && game.nightMinute < 27 * 60 + 50))}/><div className="status"><span><Wallet size={14}/> ${game.money}</span><span>{time}</span><small>{game.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ДЕНЬ {game.day}</small></div></div></header>
    <section className="content"><div className="heading"><div><small>{game.night ? 'НОЧНАЯ СМЕНА' : 'СЕМЕЙНЫЙ МОТЕЛЬ · СМЕНА'}</small><h1>{locationTitles[screen] ?? 'THE MOTEL'}</h1></div><button className="icon" onClick={save} aria-label="Сохранить"><Save size={17}/></button></div>
      {screen === 'desk' && <><LobbyScene time={time} night={game.night} hasGuest={!!game.guest} guestId={game.guest?.id ?? null} guestMood={game.guest?.id === 'bell' && game.flags.includes('guest-bell-exposed') ? 'guarded' : game.guest && (game.inspected || game.docs) ? 'wary' : 'neutral'} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onGuest={() => game.guest ? setModal('guest') : setNotice('У стойки никого нет. В мотеле тихо.')} onPhone={() => { setScreen('phone'); setModal(null); }} onBook={() => setScreen('journal')}/><div className="scene-caption"><span className="live-dot"/>{game.guest ? 'ГОСТЬ ОЖИДАЕТ У СТОЙКИ · НАЖМИ, ЧТОБЫ ПОГОВОРИТЬ' : 'МОТЕЛЬ · НИКОГО У СТОЙКИ'}</div></>}
      {screen === 'rooms' && <CorridorScene game={game} onEnter={enterRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}}/>}
      {screen === 'guest-room' && <GuestRoomScene game={game} roomId={selectedRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}} onClean={()=>{handleRoom(selectedRoom,'dirty');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {screen === 'parking' && <ParkingScene game={game} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {['guest-room','parking'].includes(screen) && <div className="inventory-overlay"><div className="inventory-label"><span>ИНВЕНТАРЬ</span><small>{game.inventory.filter(item=>!item.usedAt).length} ПРЕДМ.</small></div><div className="inventory-slots">{game.inventory.length === 0 ? <span className="inventory-empty">Пока пусто</span> : game.inventory.map(item=><button key={item.id} className={'inventory-item'+(item.usedAt?' used':'')+(selectedInventoryId===item.id?' active':'')} disabled={!!item.usedAt} onClick={()=>setSelectedInventoryId(selectedInventoryId===item.id?null:item.id)}><b>{item.title}</b><small>{item.usedAt?'ИСПОЛЬЗОВАНО':selectedInventoryId===item.id?'ВЫБРАНО':'ВЫБРАТЬ'}</small></button>)}</div>{selectedInventoryItem && <p className="inventory-hint">{selectedInventoryItem.detail} Коснись объекта и выбери «Применить».</p>}</div>}
       {screen === 'cameras' && <CameraRoom game={game} time={time} onAdvance={triggerEvent} onNotice={setNotice} onInspect={(cameraId)=>setGame(g=>inspectCamera(g,cameraId))} onRecord={()=>setGame(g=>recordCameraFigure(g))}/>}
      {screen === 'phone' && <section className="phone-room"><div className="phone-heading"><small>МЕЖДУГОРОДНЯЯ ЛИНИЯ · 01</small><span className={game.activeEvent === 'phone-whisper' ? 'phone-led ringing' : 'phone-led'}>{game.activeEvent === 'phone-whisper' ? 'INCOMING' : 'STANDBY'}</span></div><div className="phone-table"><div className="phone-shadow"/><div className="phone-handset"><i/><b/><i/></div><div className="phone-base"><div className="phone-speaker"/><div className="phone-dial"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>*</span><span>0</span><span>#</span></div><div className="phone-label">BELL SYSTEM · 1989</div></div></div><div className="phone-status"><b>{game.activeEvent === 'phone-whisper' ? 'ЛИНИЯ ЗАНЯТА' : 'НЕТ ВХОДЯЩИХ ЗВОНКОВ'}</b><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит, хотя никто не набирал номер. Трубка слегка дрожит на рычаге.' : 'В трубке слышен ровный гудок. На корпусе пожелтела наклейка с номером мотеля.'}</p><button className="primary wide" onClick={() => setNotice(game.activeEvent === 'phone-whisper' ? 'Звонок ещё не закончился. Решение нужно принять в появившемся окне.' : 'Гудок обрывается. На линии никого нет.')}>Проверить линию</button></div><p className="phone-footnote">НЕ ОСТАВЛЯЙ ТРУБКУ СНЯТОЙ НА НОЧЬ.</p></section>}
      {screen === 'journal' && <div className="journal-screen">{game.evidence.length > 0 && <section className="evidence-file"><div className="evidence-heading"><span>CASE FILE · ROUTE 9</span><b>НАЙДЕННЫЕ УЛИКИ · {game.evidence.length}</b></div>{game.evidence.map(item=><article className="evidence-item" key={item.id}><small>{item.location}</small><b>{item.title}</b><p>{item.detail}</p></article>)}</section>}<div className="journal">{game.journal.map((e, i) => <article className={e.kind} key={i}><time>{e.time}</time><p>{e.text}</p></article>)}</div></div>}
      {screen === 'plan' && <div className="plan">{['РЕСЕПШЕН|Стойка, книга, телефон','ГОСТЕВЫЕ НОМЕРА|Коридор и восемь комнат','ПРАЧЕЧНАЯ|Служебное помещение','КОМНАТА НАБЛЮДЕНИЯ|Мониторы камер','КОМНАТА ВЛАДЕЛЬЦА|Личные вещи прежнего хозяина','ПАРКОВКА|Въезд с трассы 9'].map((v, i) => <button key={v} className="plan-place" onClick={()=>{if(i===0)setScreen('desk');else if(i===1)setScreen('rooms');else if(i===3)setScreen('cameras');else if(i===5)setScreen('parking');else setNotice('Эта локация появится в следующем этапе разработки.')}}><b>0{i+1}</b><strong>{v.split('|')[0]}</strong><small>{v.split('|')[1]}</small></button>)}</div>}
      {['phone','journal','plan','cameras'].includes(screen) && <WorldExits screen={screen} onNavigate={(target) => { setScreen(target); setModal(null); setNotice(''); }}/>}
      <div className="shift"><div><b>{game.night ? 'НОЧНАЯ СМЕНА' : 'ВЕЧЕРНЯЯ СМЕНА'}</b><small>{game.night ? 'До рассвета' : 'До закрытия мотеля'}</small></div><button className="primary" disabled={game.night && (game.nightMinute < 29 * 60 + 59 || !!game.activeEvent)} onClick={nextShift}>{game.night ? <Sun size={16}/> : <Moon size={16}/>} {game.night ? (game.nightMinute < 29 * 60 + 59 ? 'Дождаться рассвета' : 'Закончить смену') : 'Закончить день'}</button></div>
    </section>
    {notice && <button className="toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
    {modal && <div className="backdrop" onClick={closeModal}><div className="modal" onClick={e => e.stopPropagation()}><button className="close" onClick={closeModal}><X/></button>
      {modal === 'saves' && <div className="save-manager"><small className="eyebrow">LOCAL STORAGE · ROUTE 9</small><h2>Сохранения</h2><p>Автосохранение работает отдельно. Здесь можно хранить три ручные точки прогресса и загружать любую из них.</p><div className="save-slots">{saveSlots.map((slot,index)=><article className="save-slot" key={index}><div className="save-slot-info"><b>СЛОТ 0{index+1}</b><small>{slot ? new Date(slot.savedAt).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : 'ПУСТО'}</small>{slot && <small>ДЕНЬ {slot.state.day} · {slot.state.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ${slot.state.money}</small>}</div><div className="save-slot-actions"><button onClick={()=>saveToSlot(index+1)}>Сохранить</button><button disabled={!slot} onClick={()=>loadFromSlot(index+1)}>Загрузить</button></div></article>)}</div></div>}
      {modal === 'guest' && game.guest && <div className="guest-dialog"><div className="guest-dialog-portrait"><img src={game.guest.id === 'bell' ? (game.flags.includes('guest-bell-exposed') || game.inspected || game.docs ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : game.guest.id === 'miller' ? (game.inspected || game.docs ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : (game.inspected || game.docs ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} className={game.inspected || game.docs || game.flags.includes('guest-bell-exposed') ? 'wary' : 'neutral'} alt={game.guest.name} /></div><div className="guest-dialog-content"><small className="eyebrow">РЕГИСТРАЦИЯ · НОМЕР {game.guest.room}</small><h2>{game.guest.name}</h2><p>{game.guest.detail}</p><blockquote>«{guestGreeting(game, game.guest)}»</blockquote>{game.guestMemory[game.guest.id] && <p className="note">Повторный визит · {game.guestMemory[game.guest.id].visits} · {game.guestMemory[game.guest.id].lastOutcome === 'refused' ? 'В прошлый раз ему отказали' : 'В прошлый раз его заселили'}</p>}<div className="document"><FileText/><span><b>Документ</b><small>{game.docs ? game.guest.document : 'Документ ещё не проверен'}</small></span><button onClick={checkDocs}>Проверить</button></div>{game.docs && <div className="document-assessment"><small>РЕЗУЛЬТАТ ПРОВЕРКИ</small><p>{guestDocumentAssessment(game.guest)}</p>{game.guest.id === 'bell' && !game.flags.includes('guest-bell-exposed') && <button className="warning-choice" onClick={confront}>Предъявить несоответствие</button>}{game.guest.id === 'bell' && game.flags.includes('guest-bell-exposed') && <p className="note">Белл отрицает, что выдавал эту бумагу за удостоверение.</p>}</div>}{game.inspected && <p className="note">Ты внимательно осмотрел гостя. Некоторые детали не сходятся.</p>}<div className="modal-actions"><button onClick={inspect}>Осмотреть</button><button onClick={refuse}>Отказать</button><button className="primary" onClick={accept}>Заселить</button></div></div></div>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">НОЧНОЕ СОБЫТИЕ · {time}</small><h2>{game.activeEvent === 'phone-whisper' ? 'Голос на линии' : game.activeEvent === 'room-knock' ? 'Стук из номера' : 'Кто-то на парковке'}</h2><div className="figure">{game.activeEvent === 'phone-whisper' ? 'INCOMING CALL' : game.activeEvent === 'room-knock' ? 'ROOM 04 · 3 KNOCKS' : 'CAM 01 · NO SIGNAL'}</div><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит сам по себе. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».' : game.activeEvent === 'room-knock' ? (game.flags.includes('guest-bell-admitted') ? 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' : 'Из занятого номера доносится три коротких удара. В книге регистрации никто не отмечал ночных посетителей.') : game.flags.includes('followed-warning') ? 'На записи человек стоит спиной к мотелю. Он не приближается к дверям и не двигается. Ты понимаешь, что предупреждение было не пустыми словами.' : game.flags.includes('guest-bell-refused') ? 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' : 'На записи стоит человек лицом к камере. Лица не разобрать. Когда ты выглядываешь в окно, там никого нет.'}</p>{game.activeEvent === 'phone-whisper' ? <div className="phone-event-actions"><button onClick={() => { setGame(g => resolvePhoneWhisper(g, 'answer')); setModal(null); setScreen('phone'); }}>Поднять трубку</button><button className="primary" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'ignore')); setModal(null); }}>Не отвечать</button>{(game.inventory.some(item => item.id === 'warning-card' && !item.usedAt) || game.flags.includes('warning-card-prepared')) && <button className="warning-choice" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'follow-note')); setModal(null); }}>Вспомнить предупреждение</button>}</div> : <button className="primary wide" onClick={() => { setGame(g => resolveNightEvent(g)); setModal(null); setScreen('journal'); }}>Закрыть запись</button>}</>}
    </div></div>}
  </main>;
}
 + game.money + '.');
        return;
      }
      setGame(g => timed(cleanRoom(g, id), 10));
      log('Убран номер ' + id + '. Расходы на уборку: $6. Номер снова готов к заселению.', 'good');
      setNotice('Номер ' + id + ' убран. Из кассы списано $6.');
    } else {
      setNotice('Номер ' + id + ': ' + (status === 'free' ? 'свободен' : 'гость внутри'));
    }
  };
  const enterRoom = (id: string) => { setGame(g => timed(g, 5)); setSelectedRoom(id); setScreen('guest-room'); setNotice(''); };
  const locationTitles: Record<string,string> = {
    desk:'Ресепшен', rooms:'Гостевой коридор', 'guest-room':'Номер '+selectedRoom,
    parking:'Парковка', cameras:'Комната наблюдения', phone:'Телефон', journal:'Книга регистрации'
  };

  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="mark">M</span><div><b>THE MOTEL</b><small>ROUTE 9 · PENNSYLVANIA</small></div></div><div className="topbar-tools"><AmbientAudio night={game.night} phoneRinging={game.activeEvent === 'phone-whisper'} cameraInterference={screen === 'cameras' && game.night && ((game.nightMinute >= 23 * 60 + 50 && game.nightMinute < 23 * 60 + 55) || (game.nightMinute >= 24 * 60 + 40 && game.nightMinute < 25 * 60) || (game.nightMinute >= 27 * 60 + 40 && game.nightMinute < 27 * 60 + 50))}/><div className="status"><span><Wallet size={14}/> ${game.money}</span><span>{time}</span><small>{game.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ДЕНЬ {game.day}</small></div></div></header>
    <section className="content"><div className="heading"><div><small>{game.night ? 'НОЧНАЯ СМЕНА' : 'СЕМЕЙНЫЙ МОТЕЛЬ · СМЕНА'}</small><h1>{locationTitles[screen] ?? 'THE MOTEL'}</h1></div><button className="icon" onClick={save} aria-label="Сохранить"><Save size={17}/></button></div>
      {screen === 'desk' && <><LobbyScene time={time} night={game.night} hasGuest={!!game.guest} guestId={game.guest?.id ?? null} guestMood={game.guest?.id === 'bell' && game.flags.includes('guest-bell-exposed') ? 'guarded' : game.guest && (game.inspected || game.docs) ? 'wary' : 'neutral'} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onGuest={() => game.guest ? setModal('guest') : setNotice('У стойки никого нет. В мотеле тихо.')} onPhone={() => { setScreen('phone'); setModal(null); }} onBook={() => setScreen('journal')}/><div className="scene-caption"><span className="live-dot"/>{game.guest ? 'ГОСТЬ ОЖИДАЕТ У СТОЙКИ · НАЖМИ, ЧТОБЫ ПОГОВОРИТЬ' : 'МОТЕЛЬ · НИКОГО У СТОЙКИ'}</div></>}
      {screen === 'rooms' && <CorridorScene game={game} onEnter={enterRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}}/>}
      {screen === 'guest-room' && <GuestRoomScene game={game} roomId={selectedRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}} onClean={()=>{handleRoom(selectedRoom,'dirty');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {screen === 'parking' && <ParkingScene game={game} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/>}
      {['guest-room','parking'].includes(screen) && <div className="inventory-overlay"><div className="inventory-label"><span>ИНВЕНТАРЬ</span><small>{game.inventory.filter(item=>!item.usedAt).length} ПРЕДМ.</small></div><div className="inventory-slots">{game.inventory.length === 0 ? <span className="inventory-empty">Пока пусто</span> : game.inventory.map(item=><button key={item.id} className={'inventory-item'+(item.usedAt?' used':'')+(selectedInventoryId===item.id?' active':'')} disabled={!!item.usedAt} onClick={()=>setSelectedInventoryId(selectedInventoryId===item.id?null:item.id)}><b>{item.title}</b><small>{item.usedAt?'ИСПОЛЬЗОВАНО':selectedInventoryId===item.id?'ВЫБРАНО':'ВЫБРАТЬ'}</small></button>)}</div>{selectedInventoryItem && <p className="inventory-hint">{selectedInventoryItem.detail} Коснись объекта и выбери «Применить».</p>}</div>}
       {screen === 'cameras' && <CameraRoom game={game} time={time} onAdvance={triggerEvent} onNotice={setNotice} onInspect={(cameraId)=>setGame(g=>inspectCamera(g,cameraId))} onRecord={()=>setGame(g=>recordCameraFigure(g))}/>}
      {screen === 'phone' && <section className="phone-room"><div className="phone-heading"><small>МЕЖДУГОРОДНЯЯ ЛИНИЯ · 01</small><span className={game.activeEvent === 'phone-whisper' ? 'phone-led ringing' : 'phone-led'}>{game.activeEvent === 'phone-whisper' ? 'INCOMING' : 'STANDBY'}</span></div><div className="phone-table"><div className="phone-shadow"/><div className="phone-handset"><i/><b/><i/></div><div className="phone-base"><div className="phone-speaker"/><div className="phone-dial"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>*</span><span>0</span><span>#</span></div><div className="phone-label">BELL SYSTEM · 1989</div></div></div><div className="phone-status"><b>{game.activeEvent === 'phone-whisper' ? 'ЛИНИЯ ЗАНЯТА' : 'НЕТ ВХОДЯЩИХ ЗВОНКОВ'}</b><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит, хотя никто не набирал номер. Трубка слегка дрожит на рычаге.' : 'В трубке слышен ровный гудок. На корпусе пожелтела наклейка с номером мотеля.'}</p><button className="primary wide" onClick={() => setNotice(game.activeEvent === 'phone-whisper' ? 'Звонок ещё не закончился. Решение нужно принять в появившемся окне.' : 'Гудок обрывается. На линии никого нет.')}>Проверить линию</button></div><p className="phone-footnote">НЕ ОСТАВЛЯЙ ТРУБКУ СНЯТОЙ НА НОЧЬ.</p></section>}
      {screen === 'journal' && <div className="journal-screen">{game.evidence.length > 0 && <section className="evidence-file"><div className="evidence-heading"><span>CASE FILE · ROUTE 9</span><b>НАЙДЕННЫЕ УЛИКИ · {game.evidence.length}</b></div>{game.evidence.map(item=><article className="evidence-item" key={item.id}><small>{item.location}</small><b>{item.title}</b><p>{item.detail}</p></article>)}</section>}<div className="journal">{game.journal.map((e, i) => <article className={e.kind} key={i}><time>{e.time}</time><p>{e.text}</p></article>)}</div></div>}
      {screen === 'plan' && <div className="plan">{['РЕСЕПШЕН|Стойка, книга, телефон','ГОСТЕВЫЕ НОМЕРА|Коридор и восемь комнат','ПРАЧЕЧНАЯ|Служебное помещение','КОМНАТА НАБЛЮДЕНИЯ|Мониторы камер','КОМНАТА ВЛАДЕЛЬЦА|Личные вещи прежнего хозяина','ПАРКОВКА|Въезд с трассы 9'].map((v, i) => <button key={v} className="plan-place" onClick={()=>{if(i===0)setScreen('desk');else if(i===1)setScreen('rooms');else if(i===3)setScreen('cameras');else if(i===5)setScreen('parking');else setNotice('Эта локация появится в следующем этапе разработки.')}}><b>0{i+1}</b><strong>{v.split('|')[0]}</strong><small>{v.split('|')[1]}</small></button>)}</div>}
      {['phone','journal','plan','cameras'].includes(screen) && <WorldExits screen={screen} onNavigate={(target) => { setScreen(target); setModal(null); setNotice(''); }}/>}
      <div className="shift"><div><b>{game.night ? 'НОЧНАЯ СМЕНА' : 'ВЕЧЕРНЯЯ СМЕНА'}</b><small>{game.night ? 'До рассвета' : 'До закрытия мотеля'}</small></div><button className="primary" disabled={game.night && (game.nightMinute < 29 * 60 + 59 || !!game.activeEvent)} onClick={nextShift}>{game.night ? <Sun size={16}/> : <Moon size={16}/>} {game.night ? (game.nightMinute < 29 * 60 + 59 ? 'Дождаться рассвета' : 'Закончить смену') : 'Закончить день'}</button></div>
    </section>
    {notice && <button className="toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
    {modal && <div className="backdrop" onClick={closeModal}><div className="modal" onClick={e => e.stopPropagation()}><button className="close" onClick={closeModal}><X/></button>
      {modal === 'saves' && <div className="save-manager"><small className="eyebrow">LOCAL STORAGE · ROUTE 9</small><h2>Сохранения</h2><p>Автосохранение работает отдельно. Здесь можно хранить три ручные точки прогресса и загружать любую из них.</p><div className="save-slots">{saveSlots.map((slot,index)=><article className="save-slot" key={index}><div className="save-slot-info"><b>СЛОТ 0{index+1}</b><small>{slot ? new Date(slot.savedAt).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : 'ПУСТО'}</small>{slot && <small>ДЕНЬ {slot.state.day} · {slot.state.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ${slot.state.money}</small>}</div><div className="save-slot-actions"><button onClick={()=>saveToSlot(index+1)}>Сохранить</button><button disabled={!slot} onClick={()=>loadFromSlot(index+1)}>Загрузить</button></div></article>)}</div></div>}
      {modal === 'guest' && game.guest && <div className="guest-dialog"><div className="guest-dialog-portrait"><img src={game.guest.id === 'bell' ? (game.flags.includes('guest-bell-exposed') || game.inspected || game.docs ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : game.guest.id === 'miller' ? (game.inspected || game.docs ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : (game.inspected || game.docs ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} className={game.inspected || game.docs || game.flags.includes('guest-bell-exposed') ? 'wary' : 'neutral'} alt={game.guest.name} /></div><div className="guest-dialog-content"><small className="eyebrow">РЕГИСТРАЦИЯ · НОМЕР {game.guest.room}</small><h2>{game.guest.name}</h2><p>{game.guest.detail}</p><blockquote>«{guestGreeting(game, game.guest)}»</blockquote>{game.guestMemory[game.guest.id] && <p className="note">Повторный визит · {game.guestMemory[game.guest.id].visits} · {game.guestMemory[game.guest.id].lastOutcome === 'refused' ? 'В прошлый раз ему отказали' : 'В прошлый раз его заселили'}</p>}<div className="document"><FileText/><span><b>Документ</b><small>{game.docs ? game.guest.document : 'Документ ещё не проверен'}</small></span><button onClick={checkDocs}>Проверить</button></div>{game.docs && <div className="document-assessment"><small>РЕЗУЛЬТАТ ПРОВЕРКИ</small><p>{guestDocumentAssessment(game.guest)}</p>{game.guest.id === 'bell' && !game.flags.includes('guest-bell-exposed') && <button className="warning-choice" onClick={confront}>Предъявить несоответствие</button>}{game.guest.id === 'bell' && game.flags.includes('guest-bell-exposed') && <p className="note">Белл отрицает, что выдавал эту бумагу за удостоверение.</p>}</div>}{game.inspected && <p className="note">Ты внимательно осмотрел гостя. Некоторые детали не сходятся.</p>}<div className="modal-actions"><button onClick={inspect}>Осмотреть</button><button onClick={refuse}>Отказать</button><button className="primary" onClick={accept}>Заселить</button></div></div></div>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">НОЧНОЕ СОБЫТИЕ · {time}</small><h2>{game.activeEvent === 'phone-whisper' ? 'Голос на линии' : game.activeEvent === 'room-knock' ? 'Стук из номера' : 'Кто-то на парковке'}</h2><div className="figure">{game.activeEvent === 'phone-whisper' ? 'INCOMING CALL' : game.activeEvent === 'room-knock' ? 'ROOM 04 · 3 KNOCKS' : 'CAM 01 · NO SIGNAL'}</div><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит сам по себе. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».' : game.activeEvent === 'room-knock' ? (game.flags.includes('guest-bell-admitted') ? 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' : 'Из занятого номера доносится три коротких удара. В книге регистрации никто не отмечал ночных посетителей.') : game.flags.includes('followed-warning') ? 'На записи человек стоит спиной к мотелю. Он не приближается к дверям и не двигается. Ты понимаешь, что предупреждение было не пустыми словами.' : game.flags.includes('guest-bell-refused') ? 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' : 'На записи стоит человек лицом к камере. Лица не разобрать. Когда ты выглядываешь в окно, там никого нет.'}</p>{game.activeEvent === 'phone-whisper' ? <div className="phone-event-actions"><button onClick={() => { setGame(g => resolvePhoneWhisper(g, 'answer')); setModal(null); setScreen('phone'); }}>Поднять трубку</button><button className="primary" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'ignore')); setModal(null); }}>Не отвечать</button>{(game.inventory.some(item => item.id === 'warning-card' && !item.usedAt) || game.flags.includes('warning-card-prepared')) && <button className="warning-choice" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'follow-note')); setModal(null); }}>Вспомнить предупреждение</button>}</div> : <button className="primary wide" onClick={() => { setGame(g => resolveNightEvent(g)); setModal(null); setScreen('journal'); }}>Закрыть запись</button>}</>}
    </div></div>}
  </main>;
}
