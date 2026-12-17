import { useEffect, useState } from 'react';
import { BedDouble, BookOpen, Camera, ClipboardList, DoorOpen, FileText, Moon, Phone, Save, ShieldAlert, Sun, Wallet, X } from 'lucide-react';
import {
  STORAGE_KEY, advanceShift, advanceNightTime, appendJournal, cleanRoom, formatNightTime, inspectGuest,
  loadGame, resolveGuest, resolveNightEvent, serializeGame, verifyGuestDocuments,
  type Entry, type GameState
} from './game/engine';

export default function App() {
  const [game, setGame] = useState<GameState>(() => loadGame(localStorage.getItem(STORAGE_KEY), localStorage.getItem('the-motel-save-v03')));
  const [screen, setScreen] = useState('desk');
  const [modal, setModal] = useState<'guest'|'phone'|'event'|null>(null);
  const [notice, setNotice] = useState('');
  const time = game.night ? formatNightTime(game.nightMinute) : '18:40';
  const log = (text: string, kind: Entry['kind'] = 'normal') => setGame(g => appendJournal(g, text, kind));
  const closeModal = () => { if (modal === 'event') setGame(g => resolveNightEvent(g)); setModal(null); };

  useEffect(() => { localStorage.setItem(STORAGE_KEY, serializeGame(game)); }, [game]);

  const save = () => {
    localStorage.setItem(STORAGE_KEY, serializeGame(game));
    setNotice('Игра сохранена на этом устройстве.');
  };
  const inspect = () => {
    if (!game.guest) return;
    setGame(g => inspectGuest(g));
    log('Вы внимательно осмотрели гостя: ' + game.guest.detail, 'warning');
  };
  const checkDocs = () => {
    const guest = game.guest;
    if (!guest) return;
    setGame(g => verifyGuestDocuments(g));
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
      setGame(g => cleanRoom(g, id));
      log('Вы убрали номер ' + id + '. Теперь он снова готов к заселению.', 'good');
      setNotice('Номер ' + id + ' убран и готов.');
    } else {
      setNotice('Номер ' + id + ': ' + (status === 'free' ? 'свободен' : 'гость внутри'));
    }
  };
  const nav = [
    { id:'desk', label:'Ресепшен', Icon:ClipboardList }, { id:'rooms', label:'Номера', Icon:BedDouble },
    { id:'cameras', label:'Камеры', Icon:Camera }, { id:'phone', label:'Телефон', Icon:Phone },
    { id:'journal', label:'Журнал', Icon:BookOpen }, { id:'plan', label:'План', Icon:DoorOpen }
  ];

  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="mark">M</span><div><b>THE MOTEL</b><small>ROUTE 9 · PENNSYLVANIA</small></div></div><div className="status"><span><Wallet size={14}/> ${game.money}</span><span>{time}</span><small>{game.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ДЕНЬ {game.day}</small></div></header>
    <section className="content"><div className="heading"><div><small>{game.night ? 'ПОСЛЕ ПОЛУНОЧИ' : 'СЕМЕЙНЫЙ МОТЕЛЬ · СМЕНА'}</small><h1>{nav.find(n => n.id === screen)?.label}</h1></div><button className="icon" onClick={save} aria-label="Сохранить"><Save size={17}/></button></div>
      {screen === 'desk' && <><div className="lobby"><div className="window"><span>VACANCY<br/><b>NO</b></span></div><div className="clock">{time}</div><div className="lamp">◉</div><div className="counter"><b>THE MOTEL</b><small>OFFICE</small></div><div className="caption">{game.night ? 'Лампа над стойкой мерцает. Где-то работает телевизор.' : 'Дождь стучит по крыше. За окном пустая трасса.'}</div></div><div className="actions">
        <button onClick={() => game.guest ? setModal('guest') : setNotice('Пока никто не подошёл к стойке.')}><ClipboardList/><span><b>{game.guest ? 'Гость: ' + game.guest.name : 'К стойке никто не подошёл'}</b><small>{game.guest ? 'Начать регистрацию' : 'На сегодня все гости обработаны'}</small></span></button>
        <button onClick={() => { setScreen('phone'); setModal('phone'); }}><Phone/><span><b>Старый телефон</b><small>Линия иногда шипит</small></span></button>
        <button onClick={() => setScreen('journal')}><BookOpen/><span><b>Книга регистрации</b><small>Последние записи и события</small></span></button>
      </div></>}
      {screen === 'rooms' && <div className="room-grid">{Object.entries(game.rooms).map(([id, state]) => <button className={'room ' + state} key={id} onClick={() => handleRoom(id, state)}><b>{id}</b><span>ROOM {id}<small>{state === 'free' ? 'Свободен' : state === 'occupied' ? 'Гость внутри' : 'Убрать номер'}</small></span></button>)}</div>}
      {screen === 'cameras' && <><div className="feeds">{['PARKING','HALL','LAUNDRY','STAIRS'].map((name, i) => <div className="feed" key={name}><small>CAM 0{i+1} · {name}</small><span>{i === 0 && game.night && game.flags.includes('parking-figure') ? '●' : '—'}</span><time>{time}:43</time></div>)}</div><button className="primary wide" disabled={!game.night || !!game.activeEvent || game.nightMinute >= 29 * 60 + 59} onClick={triggerEvent}><ShieldAlert size={16}/>{game.activeEvent ? 'Сначала разберись с событием' : game.night ? 'Проверить камеры · +20 минут' : 'Ночью камеры покажут больше'}</button></>}
      {screen === 'phone' && <div className="panel"><Phone size={42}/><div><small>ЛИНИЯ 01</small><h2>Настольный телефон</h2><p>Иногда он звонит без предупреждения. Иногда на другом конце никто не отвечает.</p><button className="primary" onClick={() => setModal('phone')}>Снять трубку</button></div></div>}
      {screen === 'journal' && <div className="journal">{game.journal.map((e, i) => <article className={e.kind} key={i}><time>{e.time}</time><p>{e.text}</p></article>)}</div>}
      {screen === 'plan' && <div className="plan">{['РЕСЕПШЕН|Стойка, книга, телефон','ГОСТЕВЫЕ НОМЕРА|Коридор и восемь комнат','ПРАЧЕЧНАЯ|Служебное помещение','КОМНАТА НАБЛЮДЕНИЯ|Мониторы камер','КОМНАТА ВЛАДЕЛЬЦА|Личные вещи прежнего хозяина','ПАРКОВКА|Въезд с трассы 9'].map((v, i) => <div key={v}><b>0{i+1}</b><strong>{v.split('|')[0]}</strong><small>{v.split('|')[1]}</small></div>)}</div>}
      <div className="shift"><div><b>{game.night ? 'НОЧНАЯ СМЕНА' : 'ВЕЧЕРНЯЯ СМЕНА'}</b><small>{game.night ? 'До рассвета' : 'До закрытия мотеля'}</small></div><button className="primary" disabled={game.night && (game.nightMinute < 29 * 60 + 59 || !!game.activeEvent)} onClick={nextShift}>{game.night ? <Sun size={16}/> : <Moon size={16}/>} {game.night ? (game.nightMinute < 29 * 60 + 59 ? 'Дождаться рассвета' : 'Закончить смену') : 'Закончить день'}</button></div>
    </section>
    <nav className="bottom">{nav.map(({id,label,Icon}) => <button key={id} className={screen === id ? 'active' : ''} onClick={() => { setScreen(id); setModal(null); }}><Icon size={19}/><small>{label}</small></button>)}</nav>
    {notice && <button className="toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
    {modal && <div className="backdrop" onClick={closeModal}><div className="modal" onClick={e => e.stopPropagation()}><button className="close" onClick={closeModal}><X/></button>
      {modal === 'guest' && game.guest && <><small className="eyebrow">РЕГИСТРАЦИЯ · НОМЕР {game.guest.room}</small><h2>{game.guest.name}</h2><p>{game.guest.detail}</p><blockquote>«{game.guest.line}»</blockquote><div className="document"><FileText/><span><b>Документ</b><small>{game.docs ? game.guest.document : 'Документ ещё не проверен'}</small></span><button onClick={checkDocs}>Проверить</button></div>{game.inspected && <p className="note">Ты внимательно осмотрел гостя. Некоторые детали не сходятся.</p>}<div className="modal-actions"><button onClick={inspect}>Осмотреть</button><button onClick={refuse}>Отказать</button><button className="primary" onClick={accept}>Заселить</button></div></>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">НОЧНОЕ СОБЫТИЕ · {time}</small><h2>{game.activeEvent === 'phone-whisper' ? 'Голос на линии' : game.activeEvent === 'room-knock' ? 'Стук из номера' : 'Кто-то на парковке'}</h2><div className="figure">{game.activeEvent === 'phone-whisper' ? 'INCOMING CALL' : game.activeEvent === 'room-knock' ? 'ROOM 04 · 3 KNOCKS' : 'CAM 01 · NO SIGNAL'}</div><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит сам по себе. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».' : game.activeEvent === 'room-knock' ? 'Из занятого номера доносится три коротких удара. В книге регистрации никто не отмечал ночных посетителей.' : 'На записи стоит человек лицом к камере. Лица не разобрать. Когда ты выглядываешь в окно, там никого нет.'}</p><button className="primary wide" onClick={() => { setGame(g => resolveNightEvent(g)); setModal(null); setScreen('journal'); }}>Закрыть запись</button></>}
    </div></div>}
  </main>;
}
