import { useEffect, useState } from 'react';
import { BedDouble, BookOpen, Camera, ClipboardList, DoorOpen, FileText, Moon, Phone, Save, ShieldAlert, Sun, Wallet, X } from 'lucide-react';

type RoomState = 'free' | 'occupied' | 'dirty';
type Guest = { id: string; name: string; room: string; detail: string; document: string; suspicious: boolean; price: number; line: string };
type Entry = { time: string; text: string; kind: 'normal' | 'warning' | 'good' };
type SaveData = { day: number; night: boolean; money: number; rooms: Record<string, RoomState>; guestIndex: number; guest: Guest | null; inspected: boolean; docs: boolean; eventSeen: boolean; journal: Entry[]; flags: string[] };

const guests: Guest[] = [
  { id: 'evelyn', name: 'Evelyn Harper', room: '04', detail: 'Женщина около сорока. Пальто промокло, хотя дождь закончился час назад. Она всё время смотрит на лестницу.', document: 'Водительское удостоверение · Огайо · фотография выцвела', suspicious: false, price: 28, line: 'Если кто-то будет спрашивать, меня здесь нет. Хорошо?' },
  { id: 'bell', name: 'Мистер Белл', room: '07', detail: 'Высокий мужчина в слишком лёгкой для этой погоды одежде. Вместо удостоверения он положил на стойку сложенный лист бумаги.', document: 'Бумага без фотографии. Имя написано от руки.', suspicious: true, price: 0, line: 'Вы ведь помните меня. Мы вчера разговаривали.' },
  { id: 'miller', name: 'Thomas Miller', room: '02', detail: 'Пожилой дальнобойщик. Пахнет табаком и дешёвым кофе. Выглядит измученным.', document: 'Водительское удостоверение · Пенсильвания · действительно', suspicious: false, price: 24, line: 'Кофе у вас ещё остался? И номер на первом этаже, если можно.' }
];
const fresh = (): SaveData => ({ day: 1, night: false, money: 126, rooms: { '01':'free','02':'free','03':'dirty','04':'free','05':'free','06':'free','07':'free','08':'free' }, guestIndex: 0, guest: guests[0], inspected: false, docs: false, eventSeen: false, journal: [{ time:'18:40', text:'Вы открыли мотель и приняли ключи от стойки. В книге остались записи прежнего владельца.', kind:'normal' }], flags: [] });
const load = (): SaveData => { try { const raw = localStorage.getItem('the-motel-save-v03'); return raw ? { ...fresh(), ...JSON.parse(raw) } : fresh(); } catch { return fresh(); } };

export default function App() {
  const [game, setGame] = useState<SaveData>(load);
  const [screen, setScreen] = useState('desk');
  const [modal, setModal] = useState<'guest'|'phone'|'event'|null>(null);
  const [notice, setNotice] = useState('');
  const time = game.night ? '02:17' : '18:40';
  const log = (text: string, kind: Entry['kind'] = 'normal') => setGame(g => ({ ...g, journal: [{ time: g.night ? '02:17' : '18:40', text, kind }, ...g.journal].slice(0, 40) }));
  useEffect(() => { localStorage.setItem('the-motel-save-v03', JSON.stringify(game)); }, [game]);
  const save = () => { localStorage.setItem('the-motel-save-v03', JSON.stringify(game)); setNotice('Игра сохранена на этом устройстве.'); };
  const inspect = () => { if (!game.guest) return; setGame(g => ({ ...g, inspected: true })); log('Вы внимательно осмотрели гостя: ' + game.guest.detail, 'warning'); };
  const checkDocs = () => { if (!game.guest) return; setGame(g => ({ ...g, docs: true })); log('Проверены документы: ' + game.guest!.document, game.guest.suspicious ? 'warning' : 'good'); setNotice(game.guest.suspicious ? 'Документ не подтверждает личность.' : 'Документы выглядят подлинными.'); };
  const accept = () => {
    const guest = game.guest; if (!guest) return;
    if (guest.suspicious && !game.docs) { setNotice('Сначала проверь документы.'); return; }
    if (game.rooms[guest.room] !== 'free') { setNotice('Назначенный номер занят.'); return; }
    setGame(g => ({ ...g, rooms: { ...g.rooms, [guest.room]: 'occupied' }, money: g.money + guest.price, guest: null, guestIndex: g.guestIndex + 1 }));
    log(guest.name + ' получил ключ от номера ' + guest.room + '. Оплата: $' + guest.price + '.', guest.suspicious ? 'warning' : 'good'); setModal(null);
  };
  const refuse = () => { if (!game.guest) return; const g = game.guest; setGame(s => ({ ...s, guest: null, guestIndex: s.guestIndex + 1, flags: g.suspicious ? [...s.flags, 'refused-stranger'] : s.flags })); log('Вы отказали ' + g.name + ' в заселении.', g.suspicious ? 'good' : 'warning'); setModal(null); };
  const nextShift = () => {
    if (!game.night) { setGame(g => ({ ...g, night: true, eventSeen: false })); log('Наступила ночь. Вы закрыли входную дверь и включили мониторы.'); setScreen('cameras'); }
    else { setGame(g => ({ ...g, day: g.day + 1, night: false, guestIndex: 0, guest: guests[g.day % guests.length], inspected: false, docs: false, eventSeen: false })); log('Смена закончилась. Утренний свет медленно заполнил парковку.', 'good'); setScreen('desk'); }
  };
  const triggerEvent = () => { if (game.eventSeen) return; setGame(g => ({ ...g, eventSeen: true, flags: [...g.flags, 'parking-figure'] })); log('На камере парковки появилась фигура. Когда вы посмотрели в окно, парковка была пуста.', 'warning'); setModal('event'); };
  const nav = [
    { id:'desk', label:'Ресепшен', Icon:ClipboardList }, { id:'rooms', label:'Номера', Icon:BedDouble },
    { id:'cameras', label:'Камеры', Icon:Camera }, { id:'phone', label:'Телефон', Icon:Phone },
    { id:'journal', label:'Журнал', Icon:BookOpen }, { id:'plan', label:'План', Icon:DoorOpen }
  ];
  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="mark">M</span><div><b>THE MOTEL</b><small>ROUTE 9 · PENNSYLVANIA</small></div></div><div className="status"><span><Wallet size={14}/> ${game.money}</span><span>{time}</span><small>{game.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ДЕНЬ {game.day}</small></div></header>
    <section className="content"><div className="heading"><div><small>{game.night ? 'ПОСЛЕ ПОЛУНОЧИ' : 'СЕМЕЙНЫЙ МОТЕЛЬ · СМЕНА'}</small><h1>{nav.find(n => n.id === screen)?.label}</h1></div><button className="icon" onClick={save} aria-label="Сохранить"><Save size={17}/></button></div>
      {screen === 'desk' && <><div className="lobby"><div className="window"><span>VACANCY<br/><b>NO</b></span></div><div className="clock">{time}</div><div className="lamp">◉</div><div className="counter"><b>THE MOTEL</b><small>OFFICE</small></div><div className="caption">{game.night ? 'Лампа над стойкой мерцает. Где-то работает телевизор.' : 'Дождь стучит по крыше. За окном пустая трасса.'}</div></div><div className="actions">
        <button onClick={() => game.guest ? setModal('guest') : setNotice('Пока никто не подошёл к стойке.')}><ClipboardList/><span><b>{game.guest ? 'Гость: ' + game.guest.name : 'К стойке никто не подошёл'}</b><small>{game.guest ? 'Начать регистрацию' : 'Осмотреть стойку'}</small></span></button>
        <button onClick={() => { setScreen('phone'); setModal('phone'); }}><Phone/><span><b>Старый телефон</b><small>Линия иногда шипит</small></span></button>
        <button onClick={() => setScreen('journal')}><BookOpen/><span><b>Книга регистрации</b><small>Последние записи и события</small></span></button>
      </div></>}
      {screen === 'rooms' && <div className="room-grid">{Object.entries(game.rooms).map(([id, state]) => <button className={'room ' + state} key={id} onClick={() => setNotice('Номер ' + id + ': ' + (state === 'free' ? 'свободен' : state === 'occupied' ? 'занят' : 'требует уборки'))}><b>{id}</b><span>ROOM {id}<small>{state === 'free' ? 'Свободен' : state === 'occupied' ? 'Гость внутри' : 'Нужна уборка'}</small></span></button>)}</div>}
      {screen === 'cameras' && <><div className="feeds">{['PARKING','HALL','LAUNDRY','STAIRS'].map((name, i) => <div className="feed" key={name}><small>CAM 0{i+1} · {name}</small><span>{i === 0 && game.night && game.eventSeen ? '●' : '—'}</span><time>{time}:43</time></div>)}</div><button className="primary wide" disabled={!game.night || game.eventSeen} onClick={triggerEvent}><ShieldAlert size={16}/>{game.eventSeen ? 'Событие зафиксировано' : game.night ? 'Проверить странный сигнал' : 'Ночью камеры покажут больше'}</button></>}
      {screen === 'phone' && <div className="panel"><Phone size={42}/><div><small>ЛИНИЯ 01</small><h2>Настольный телефон</h2><p>Иногда он звонит без предупреждения. Иногда на другом конце никто не отвечает.</p><button className="primary" onClick={() => setModal('phone')}>Снять трубку</button></div></div>}
      {screen === 'journal' && <div className="journal">{game.journal.map((e, i) => <article className={e.kind} key={i}><time>{e.time}</time><p>{e.text}</p></article>)}</div>}
      {screen === 'plan' && <div className="plan">{['РЕСЕПШЕН|Стойка, книга, телефон','ГОСТЕВЫЕ НОМЕРА|Коридор и восемь комнат','ПРАЧЕЧНАЯ|Служебное помещение','КОМНАТА НАБЛЮДЕНИЯ|Мониторы камер','КОМНАТА ВЛАДЕЛЬЦА|Личные вещи прежнего хозяина','ПАРКОВКА|Въезд с трассы 9'].map((v, i) => <div key={v}><b>0{i+1}</b><strong>{v.split('|')[0]}</strong><small>{v.split('|')[1]}</small></div>)}</div>}
      <div className="shift"><div><b>{game.night ? 'НОЧНАЯ СМЕНА' : 'ВЕЧЕРНЯЯ СМЕНА'}</b><small>{game.night ? 'До рассвета' : 'До закрытия мотеля'}</small></div><button className="primary" onClick={nextShift}>{game.night ? <Sun size={16}/> : <Moon size={16}/>} {game.night ? 'Дождаться утра' : 'Закончить день'}</button></div>
    </section>
    <nav className="bottom">{nav.map(({id,label,Icon}) => <button key={id} className={screen === id ? 'active' : ''} onClick={() => { setScreen(id); setModal(null); }}><Icon size={19}/><small>{label}</small></button>)}</nav>
    {notice && <button className="toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
    {modal && <div className="backdrop" onClick={() => setModal(null)}><div className="modal" onClick={e => e.stopPropagation()}><button className="close" onClick={() => setModal(null)}><X/></button>
      {modal === 'guest' && game.guest && <><small className="eyebrow">РЕГИСТРАЦИЯ · НОМЕР {game.guest.room}</small><h2>{game.guest.name}</h2><p>{game.guest.detail}</p><blockquote>«{game.guest.line}»</blockquote><div className="document"><FileText/><span><b>Документ</b><small>{game.docs ? game.guest.document : 'Документ ещё не проверен'}</small></span><button onClick={checkDocs}>Проверить</button></div>{game.inspected && <p className="note">Ты внимательно осмотрел гостя. Некоторые детали не сходятся.</p>}<div className="modal-actions"><button onClick={inspect}>Осмотреть</button><button onClick={refuse}>Отказать</button><button className="primary" onClick={accept}>Заселить</button></div></>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">КАМЕРА 01 · 02:17</small><h2>Кто-то на парковке</h2><div className="figure">NO SIGNAL</div><p>На записи стоит человек лицом к камере. Лица не разобрать. Когда ты выглядываешь в окно, там никого нет.</p><button className="primary wide" onClick={() => { setModal(null); setScreen('journal'); }}>Закрыть запись</button></>}
    </div></div>}
  </main>;
}