import { useEffect, useState } from 'react';
import { BookOpen, Camera, FileText, Moon, Phone, Save, ShieldAlert, Sun, Wallet, X, ArrowLeft, ArrowRight, ArrowUpRight, DoorOpen } from 'lucide-react';
import {
  STORAGE_KEY, advanceShift, advanceNightTime, appendJournal, cleanRoom, formatNightTime, inspectGuest,
  loadGame, resolveGuest, resolveNightEvent, serializeGame, verifyGuestDocuments,
  discoverEvidence, inspectCamera, recordCameraFigure, takeInventoryItem, useInventoryItem, resolvePhoneWhisper, guestGreeting, type Evidence, type Entry, type GameState, type InventoryItem
} from './game/engine';


function LobbyScene({ time, night, hasGuest, onNotice, onGuest, onPhone, onBook, onNavigate }: { time: string; night: boolean; hasGuest: boolean; onNotice: (message: string) => void; onGuest: () => void; onPhone: () => void; onBook: () => void; onNavigate: (target: string) => void }) {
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
    <svg viewBox="305 0 290 520" role="img" aria-label="Интерьер старого семейного мотеля: стойка регистрации, дождливое окно и тёплая лампа" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="wall" x2="0" y2="1"><stop stopColor="#38372f"/><stop offset="1" stopColor="#201f1a"/></linearGradient>
        <linearGradient id="windowNight" x2="0" y2="1"><stop stopColor="#111d24"/><stop offset=".62" stopColor="#29383a"/><stop offset="1" stopColor="#171d1b"/></linearGradient>
        <linearGradient id="counterWood" x2="0" y2="1"><stop stopColor="#76563a"/><stop offset=".16" stopColor="#4a3527"/><stop offset="1" stopColor="#211b16"/></linearGradient>
        <radialGradient id="lampGlow"><stop stopColor="#f4c778" stopOpacity=".46"/><stop offset="1" stopColor="#e9b55b" stopOpacity="0"/></radialGradient>
        <pattern id="wallpaper" width="38" height="38" patternUnits="userSpaceOnUse"><path d="M19 0V38M0 19H38" stroke="#b09a70" strokeOpacity=".07" strokeWidth="1"/><circle cx="19" cy="19" r="2" fill="#b09a70" fillOpacity=".08"/></pattern>
        <filter id="softGlow"><feGaussianBlur stdDeviation="13"/></filter>
      </defs>
      <rect width="900" height="520" fill="url(#wall)"/><rect width="900" height="520" fill="url(#wallpaper)"/>
      <path d="M0 0H900V42H0Z" fill="#171713"/><path d="M0 43H900" stroke="#8e7853" strokeOpacity=".4"/>
      <rect x="162" y="75" width="575" height="267" rx="3" fill="#171714" stroke="#8d7650" strokeWidth="15"/>
      <rect x="178" y="91" width="543" height="235" fill="url(#windowNight)"/>
      <path d="M178 253Q270 213 365 250T550 246T721 236V326H178Z" fill="#151d1b"/>
      <path d="M178 286L721 265M178 300L721 279" stroke="#a8b7b1" strokeOpacity=".1" strokeWidth="2"/>
      <path d="M430 91V326M178 208H721" stroke="#7d735e" strokeWidth="5" opacity=".8"/>
      <g className="rain-streaks" opacity=".38" stroke="#b9c9c4" strokeWidth="2"><path d="M240 94L208 198M298 92L265 214M372 94L344 188M505 95L474 214M606 93L579 211M680 95L649 212"/><path d="M228 220L201 298M320 217L291 309M557 217L529 310M684 216L655 306"/></g>
      <g transform="translate(550 108)"><rect width="132" height="58" rx="2" fill="#18201d" stroke="#b49b69" strokeWidth="2"/><text x="66" y="22" textAnchor="middle" fill="#d9c397" fontSize="12" fontFamily="monospace" letterSpacing="3">MOTEL</text><text x="66" y="45" textAnchor="middle" fill="#d9c397" fontSize="23" fontFamily="Georgia">VACANCY</text></g>
      <rect x="0" y="354" width="900" height="166" fill="#191713"/><path d="M0 356H900" stroke="#9d8053" strokeWidth="8"/><path d="M0 374L900 374V520H0Z" fill="url(#counterWood)"/><path d="M0 389H900M0 502H900" stroke="#bd9360" strokeOpacity=".2" strokeWidth="3"/>
      <ellipse className="lamp-aura" cx="145" cy="358" rx="150" ry="105" fill="url(#lampGlow)" filter="url(#softGlow)"/>
      <g transform="translate(126 250)"><path d="M0 80L-23 4H43L21 80Z" fill="#b49a6c"/><path d="M-23 4Q10 -15 43 4" fill="#d0b77e"/><path d="M10 80V115" stroke="#a58a5b" strokeWidth="7"/><ellipse cx="10" cy="116" rx="36" ry="8" fill="#3c3022"/></g>
      <g transform="translate(350 385)"><rect width="195" height="84" rx="3" fill="#2a251e" stroke="#9b7a4d" strokeWidth="3"/><rect x="10" y="10" width="175" height="64" fill="#171613"/><text x="97" y="39" fill="#c6a878" textAnchor="middle" fontSize="18" fontFamily="Georgia" letterSpacing="4">THE MOTEL</text><text x="97" y="58" fill="#84745a" textAnchor="middle" fontSize="9" fontFamily="monospace" letterSpacing="3">OFFICE · ROUTE 9</text></g>
      <g transform="translate(608 372)"><rect width="110" height="12" rx="2" fill="#a77c4d"/><rect x="7" y="-25" width="96" height="25" fill="#30271e" stroke="#8f7048"/><path d="M17 -25V-47H93V-25" fill="#493522" stroke="#9d7c50"/><circle cx="55" cy="-36" r="5" fill="#c8a36a"/></g>
      <g transform="translate(754 287)"><rect width="83" height="68" fill="#31271e" stroke="#8b714d" strokeWidth="3"/><rect x="8" y="8" width="67" height="52" fill="#171916"/><circle cx="41" cy="34" r="3" fill="#c9aa70"/><text x="41" y="81" textAnchor="middle" fill="#a58c64" fontSize="9" fontFamily="monospace">ROOM KEYS</text></g>
      <g transform="translate(42 310)"><rect x="0" y="0" width="67" height="44" rx="3" fill="#29241c" stroke="#92764e" strokeWidth="2"/><path d="M12 9H55M12 17H48M12 25H52" stroke="#bba477" strokeWidth="2" opacity=".7"/><text x="33" y="57" textAnchor="middle" fill="#a58c64" fontSize="8" fontFamily="monospace">GUEST BOOK</text></g>
      <g transform="translate(488 24)"><rect width="94" height="38" rx="2" fill="#171714" stroke="#806a49"/><text x="47" y="24" textAnchor="middle" fill="#c4a878" fontSize="17" fontFamily="monospace">{time}</text></g>
      <g className={hasGuest ? "lobby-guest waiting" : "lobby-guest"}>
        <ellipse cx="451" cy="355" rx="53" ry="8" fill="#080807" opacity=".65"/>
        <path d="M418 284Q420 258 451 255Q482 258 484 284L493 358H409Z" fill="#24231f" stroke="#6c5a43" strokeWidth="3"/>
        <path d="M430 275Q451 292 472 275L480 354H422Z" fill="#39352c"/>
        <path d="M435 258Q438 231 452 231Q468 232 470 258L463 275H440Z" fill="#b18c6b"/>
        <path d="M437 250Q449 224 470 245L470 254Q451 247 438 260Z" fill="#2b2621"/>
        <path d="M438 280L420 320M465 280L481 320" stroke="#aa8c68" strokeWidth="9" strokeLinecap="round"/>
        <path d="M440 266Q451 271 464 266" stroke="#3b2b24" strokeWidth="2" fill="none"/>
      </g>
      <g transform="translate(218 386)">
        <path d="M0 8Q0 0 9 0H63Q72 0 72 8V36H0Z" fill="#29251e" stroke="#9b7a4d" strokeWidth="2"/>
        <path d="M8 9H64M8 16H64M8 23H64" stroke="#bca77e" strokeWidth="2" opacity=".75"/>
        <path d="M24 0V-10H48V0" fill="#51402d" stroke="#9b7a4d" strokeWidth="2"/>
      </g>
      <rect width="900" height="520" fill={night ? "#0a141a" : "#c28b4b"} opacity={night ? ".16" : ".05"}/><path d="M0 0H900V520H0Z" fill="none" stroke="#080806" strokeWidth="36" opacity=".38"/>
      <g transform="translate(312 315)">
        <ellipse className="lamp-aura" cx="22" cy="30" rx="38" ry="40" fill="#e9b55b" opacity=".10" filter="url(#softGlow)"/>
        <path d="M0 16L-8 -7H50L42 16Z" fill="#b49a6c" stroke="#6c5638" strokeWidth="2"/>
        <path d="M-8 -7Q21 -24 50 -7" fill="#d0b77e"/>
        <path d="M21 16V52" stroke="#a58a5b" strokeWidth="6"/>
        <ellipse cx="21" cy="53" rx="27" ry="6" fill="#3c3022"/>
      </g>
      <g transform="translate(313 405) rotate(-4 30 18)">
        <rect width="64" height="42" rx="3" fill="#29241c" stroke="#b18e5a" strokeWidth="2"/>
        <path d="M8 9H55M8 17H48M8 25H53M8 33H39" stroke="#c7ad7b" strokeWidth="2" opacity=".8"/>
        <path d="M0 2L32 14L64 2" fill="none" stroke="#8e714a" strokeWidth="2"/>
        <text x="32" y="55" textAnchor="middle" fill="#b79b6a" fontSize="7" fontFamily="monospace" letterSpacing="1">GUEST BOOK</text>
      </g>
      <g transform="translate(548 255)">
        <rect width="43" height="64" rx="2" fill="#30271e" stroke="#8b714d" strokeWidth="3"/>
        <path d="M7 10H36M7 22H36M7 34H36M7 46H36" stroke="#a88a5b" strokeWidth="2"/>
        <g fill="#c6a36a"><circle cx="13" cy="10" r="3"/><circle cx="29" cy="22" r="3"/><circle cx="17" cy="34" r="3"/></g>
        <text x="21" y="76" textAnchor="middle" fill="#a58c64" fontSize="7" fontFamily="monospace">KEYS</text>
      </g>
      <g transform="translate(526 407)">
        <path d="M4 23Q2 4 25 4Q48 4 46 23V39H4Z" fill="#24211b" stroke="#a78350" strokeWidth="3"/>
        <path d="M10 19Q25 12 40 19" fill="none" stroke="#c0a16c" strokeWidth="3"/>
        <rect x="12" y="25" width="26" height="10" rx="4" fill="#151512" stroke="#8c7048"/>
        <path d="M25 4V-3" stroke="#b89b68" strokeWidth="3"/>
        <text x="25" y="53" textAnchor="middle" fill="#a58c64" fontSize="7" fontFamily="monospace">TELEPHONE</text>
      </g>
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
      <div className="corridor-ceiling"/><div className="corridor-backwall"/>
      <div className="corridor-perspective"/>
      <div className="corridor-runner"/>
      <div className="corridor-sconce left"/><div className="corridor-sconce right"/>
      <div className="corridor-sign">ROOMS <span>01 — 08</span></div>
      <div className="corridor-end"><span>EXIT</span></div>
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
      <div className="parking-sky"/><div className="parking-horizon"/>
      <div className="parking-motel"><div className="parking-roof"/><div className="parking-windows"><i/><i/><i/><i/></div><b>THE MOTEL</b><small>VACANCY</small></div>
      <div className="parking-sign"><b>M</b><span>VACANCY</span></div>
      <div className="parking-lamp lamp-one"><i/></div><div className="parking-lamp lamp-two"><i/></div>
      <div className="parking-pavement"/>
      <div className="parking-car"><i/><b/><span/></div>
      <div className="parking-road"/>
      <div className="parking-drain"/>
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
      <div className="room-ceiling"/><div className="room-wall"/>
      <div className="room-window"><i/><b>{anomaly?'?':'ROUTE 9'}</b></div>
      <div className="room-curtain left"/><div className="room-curtain right"/>
      <div className="room-picture"><span>THE</span><b>MOTEL</b></div>
      <div className="room-bed"><div className="room-headboard"/><div className="room-pillow"/><div className="room-blanket"/></div>
      <div className="room-nightstand"><i/><b/></div>
      <div className="room-lamp"><i/></div>
      <div className="room-closet"><i/><b/></div>
      <div className="room-bathdoor"><span>BATH</span></div>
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
  const [modal, setModal] = useState<'guest'|'phone'|'event'|null>(null);
  const [notice, setNotice] = useState('');
  const [selectedInventoryId, setSelectedInventoryId] = useState<string | null>(null);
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
    const item = game.inventory.find(entry => entry.id === itemId); if (!item || item.usedAt) return;
    setGame(g => appendJournal(useInventoryItem(g, itemId, targetId, targetLabel), 'Использован предмет «' + item.title + '»: ' + targetLabel + '.', 'warning'));
    setSelectedInventoryId(null); setNotice('Предмет использован. Запись добавлена в книгу.');
  };
  const save = () => {
    localStorage.setItem(STORAGE_KEY, serializeGame(game));
    setNotice('Игра сохранена на этом устройстве.');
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
      setGame(g => timed(cleanRoom(g, id), 10));
      log('Вы убрали номер ' + id + '. Теперь он снова готов к заселению.', 'good');
      setNotice('Номер ' + id + ' убран и готов.');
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
    <header className="topbar"><div className="brand"><span className="mark">M</span><div><b>THE MOTEL</b><small>ROUTE 9 · PENNSYLVANIA</small></div></div><div className="status"><span><Wallet size={14}/> ${game.money}</span><span>{time}</span><small>{game.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ДЕНЬ {game.day}</small></div></header>
    <section className="content"><div className="heading"><div><small>{game.night ? 'НОЧНАЯ СМЕНА' : 'СЕМЕЙНЫЙ МОТЕЛЬ · СМЕНА'}</small><h1>{locationTitles[screen] ?? 'THE MOTEL'}</h1></div><button className="icon" onClick={save} aria-label="Сохранить"><Save size={17}/></button></div>
      {screen === 'desk' && <><LobbyScene time={time} night={game.night} hasGuest={!!game.guest} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onGuest={() => game.guest ? setModal('guest') : setNotice('У стойки никого нет. В мотеле тихо.')} onPhone={() => { setScreen('phone'); setModal(null); }} onBook={() => setScreen('journal')}/><div className="scene-caption"><span className="live-dot"/>{game.guest ? 'ГОСТЬ ОЖИДАЕТ У СТОЙКИ · НАЖМИ, ЧТОБЫ ПОГОВОРИТЬ' : 'МОТЕЛЬ · НИКОГО У СТОЙКИ'}</div></>}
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
      {modal === 'guest' && game.guest && <><small className="eyebrow">РЕГИСТРАЦИЯ · НОМЕР {game.guest.room}</small><h2>{game.guest.name}</h2><p>{game.guest.detail}</p><blockquote>«{guestGreeting(game, game.guest)}»</blockquote>{game.guestMemory[game.guest.id] && <p className="note">Повторный визит · {game.guestMemory[game.guest.id].visits} · {game.guestMemory[game.guest.id].lastOutcome === 'refused' ? 'В прошлый раз ему отказали' : 'В прошлый раз его заселили'}</p>}<div className="document"><FileText/><span><b>Документ</b><small>{game.docs ? game.guest.document : 'Документ ещё не проверен'}</small></span><button onClick={checkDocs}>Проверить</button></div>{game.inspected && <p className="note">Ты внимательно осмотрел гостя. Некоторые детали не сходятся.</p>}<div className="modal-actions"><button onClick={inspect}>Осмотреть</button><button onClick={refuse}>Отказать</button><button className="primary" onClick={accept}>Заселить</button></div></>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">НОЧНОЕ СОБЫТИЕ · {time}</small><h2>{game.activeEvent === 'phone-whisper' ? 'Голос на линии' : game.activeEvent === 'room-knock' ? 'Стук из номера' : 'Кто-то на парковке'}</h2><div className="figure">{game.activeEvent === 'phone-whisper' ? 'INCOMING CALL' : game.activeEvent === 'room-knock' ? 'ROOM 04 · 3 KNOCKS' : 'CAM 01 · NO SIGNAL'}</div><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит сам по себе. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».' : game.activeEvent === 'room-knock' ? (game.flags.includes('guest-bell-admitted') ? 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' : 'Из занятого номера доносится три коротких удара. В книге регистрации никто не отмечал ночных посетителей.') : game.flags.includes('followed-warning') ? 'На записи человек стоит спиной к мотелю. Он не приближается к дверям и не двигается. Ты понимаешь, что предупреждение было не пустыми словами.' : game.flags.includes('guest-bell-refused') ? 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' : 'На записи стоит человек лицом к камере. Лица не разобрать. Когда ты выглядываешь в окно, там никого нет.'}</p>{game.activeEvent === 'phone-whisper' ? <div className="phone-event-actions"><button onClick={() => { setGame(g => resolvePhoneWhisper(g, 'answer')); setModal(null); setScreen('phone'); }}>Поднять трубку</button><button className="primary" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'ignore')); setModal(null); }}>Не отвечать</button>{game.inventory.some(item => item.id === 'warning-card') && <button className="warning-choice" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'follow-note')); setModal(null); }}>Вспомнить предупреждение</button>}</div> : <button className="primary wide" onClick={() => { setGame(g => resolveNightEvent(g)); setModal(null); setScreen('journal'); }}>Закрыть запись</button>}</>}
    </div></div>}
  </main>;
}
