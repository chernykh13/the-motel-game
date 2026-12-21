import { useEffect, useRef, useState } from 'react';
import { BookOpen, Camera, FileText, Moon, Phone, Save, ShieldAlert, Sun, Wallet, X, ArrowLeft, ArrowRight, ArrowUpRight, DoorOpen } from 'lucide-react';
import {
  STORAGE_KEY, createInitialState, advanceShift, advanceDayTime, advanceNightTime, appendJournal, cleanRoom, formatNightTime, inspectGuest, questionGuestAboutObservation, pressGuestContradiction, getGuestRequest, resolveGuestRequest, getRoomServiceIssue, resolveRoomServiceIssue, getResidentForRoom, getResidentDialogue, resolveResidentConversation, getResidentCorridorRoom, resolveResidentCorridorEncounter, isRoomLightOn, toggleRoomLight, checkResidentRoomDoor,
  loadGame, resolveGuest, resolveNightEvent, resolveGuestNightIncident, resolveMaintenanceNightEvent, resolveConfessionEcho, isRegularGuest, serializeGame, verifyGuestDocuments, washLaundry, LAUNDRY_WASH_MINUTES, getShiftForecast, getLastShiftReport, getActiveNightEvent, resolveRoom08NightEvent, repairMaintenance, MAINTENANCE_REPAIR_COST, MAINTENANCE_PATCH_COST, ROOM_CLEANING_MINUTES, MAINTENANCE_PATCH_MINUTES, MAINTENANCE_REPAIR_MINUTES, getMaintenanceWarnings, isCameraSignalLost, type MaintenanceSystem,
  discoverEvidence, inspectRoom08, inspectCamera, recordCameraFigure, recordResidentMovement, recordResidentCorridorMovement, takeInventoryItem, useInventoryItem, canUseInventoryItem, resolvePhoneWhisper, guestGreeting, guestDocumentAssessment, confrontGuestLie, type Evidence, type Entry, type GameState, type InventoryItem, type RoomServiceIssue
} from '../game/engine';
import ScenePortals from './ScenePortals';

function OwnerRoomScene({ game, onEvidence, onNavigate, onNotice, onRepair }: { game: GameState; onEvidence: (evidence: Evidence) => void; onNavigate: (target: string) => void; onNotice: (message: string) => void; onRepair: (system: MaintenanceSystem, mode: 'temporary' | 'full') => void }) {
  const [selected, setSelected] = useState<'ledger'|'photo'|'drawer'|'maintenance'|null>(null);
  const [repairSession, setRepairSession] = useState<{ system: MaintenanceSystem; mode: 'temporary' | 'full'; step: number } | null>(null);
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
  const repairLabels: Record<MaintenanceSystem, string> = { heating: 'Отопление', plumbing: 'Водопровод', electrical: 'Электрика' };
  const getMaintenanceSymptom = (system: MaintenanceSystem, condition: number) => {
    if (condition >= 90) return 'Работает штатно. Видимых неисправностей нет.';
    if (system === 'heating') return condition < 30 ? 'Котёл глохнет. В трубах слышен резкий металлический стук.' : condition < 50 ? 'Радиаторы холодеют, давление нестабильно.' : condition < 75 ? 'Котёл часто перезапускается, тепло распределяется неравномерно.' : 'Слышен редкий стук в трубах. Нужна проверка клапана.';
    if (system === 'plumbing') return condition < 30 ? 'Сильная протечка. Вода уже собирается под трубами.' : condition < 50 ? 'Соединение подтекает, напор заметно падает.' : condition < 75 ? 'Под раковиной влажно. Вентиль закрывается туго.' : 'На стыке выступают капли. Стоит проверить прокладку.';
    return condition < 30 ? 'Питание пропадает. Щиток нагревается и пахнет гарью.' : condition < 50 ? 'Свет мигает, камеры могут терять сигнал.' : condition < 75 ? 'Лампы иногда мерцают. Контакт в щитке нестабилен.' : 'Слышно тихое потрескивание у щитка.';
  };
  const repairSteps: Record<MaintenanceSystem, { full: string[]; temporary: string }> = {
    heating: { full: ['Отключи котёл и дождись, пока погаснет индикатор.', 'Сбрось давление через сервисный клапан.', 'Замени изношенный клапан на новый.', 'Запусти котёл и проверь, ровно ли держится давление.'], temporary: 'Закрепи повреждённое соединение временным хомутом.' },
    plumbing: { full: ['Перекрой главный вентиль подачи воды.', 'Слей остатки воды из повреждённого участка.', 'Установи новую прокладку и затяни соединение.', 'Открой вентиль и проверь стык на протечку.'], temporary: 'Обмотай повреждённый стык ремонтной лентой.' },
    electrical: { full: ['Отключи линию на главном щитке.', 'Извлеки перегоревший предохранитель.', 'Установи исправный предохранитель.', 'Верни питание и проверь индикатор нагрузки.'], temporary: 'Установи временную перемычку на повреждённый контакт.' }
  };
  const startRepair = (system: MaintenanceSystem, mode: 'temporary' | 'full') => {
    setRepairSession({ system, mode, step: 0 });
  };
  const performRepairStep = () => {
    if (!repairSession) return;
    const { system, mode, step } = repairSession;
    const total = mode === 'temporary' ? 2 : 4;
    if (step + 1 >= total) {
      setRepairSession(null);
      setSelected('maintenance');
      onRepair(system, mode);
      return;
    }
    setRepairSession({ ...repairSession, step: step + 1 });
  };
  const repairActionLabels: Record<MaintenanceSystem, { full: string[]; temporary: [string, string] }> = {
    heating: { full: ['Отключить котёл', 'Сбросить давление', 'Заменить клапан', 'Проверить запуск'], temporary: ['Отключить котёл', 'Закрепить соединение'] },
    plumbing: { full: ['Перекрыть вентиль', 'Слить воду', 'Заменить прокладку', 'Проверить герметичность'], temporary: ['Перекрыть вентиль', 'Обмотать стык'] },
    electrical: { full: ['Изолировать линию', 'Извлечь предохранитель', 'Установить новый', 'Проверить питание'], temporary: ['Изолировать линию', 'Закрепить контакт'] }
  };
  const currentRepairStep = repairSession
    ? (repairSession.mode === 'temporary'
      ? [repairSteps[repairSession.system].full[0], repairSteps[repairSession.system].temporary][repairSession.step]
      : repairSteps[repairSession.system].full[repairSession.step])
    : '';
  const currentRepairAction = repairSession
    ? repairActionLabels[repairSession.system][repairSession.mode][repairSession.step]
    : '';
  const repairChoices: Record<MaintenanceSystem, { full: string[][]; temporary: string[][] }> = {
    heating: {
      full: [
        ['Отключить котёл', 'Сразу открыть клапан', 'Поднять давление'],
        ['Сбросить давление', 'Запустить насос', 'Снять радиатор'],
        ['Заменить клапан', 'Затянуть старый клапан', 'Отключить электричество'],
        ['Проверить запуск', 'Снова сбросить давление', 'Оставить котёл выключенным']
      ],
      temporary: [
        ['Отключить котёл', 'Открыть клапан', 'Поднять давление'],
        ['Закрепить соединение', 'Заменить весь котёл', 'Запустить котёл без проверки']
      ]
    },
    plumbing: {
      full: [
        ['Перекрыть вентиль', 'Открыть все краны', 'Увеличить напор'],
        ['Слить воду', 'Снять счётчик', 'Открыть главный вентиль'],
        ['Заменить прокладку', 'Замотать трубу тканью', 'Сильнее затянуть старую гайку'],
        ['Проверить герметичность', 'Оставить вентиль закрытым', 'Снова ослабить соединение']
      ],
      temporary: [
        ['Перекрыть вентиль', 'Открыть кран', 'Увеличить напор'],
        ['Обмотать стык', 'Снять трубу', 'Открыть вентиль до упора']
      ]
    },
    electrical: {
      full: [
        ['Изолировать линию', 'Коснуться контакта', 'Подать питание'],
        ['Извлечь предохранитель', 'Замкнуть контакты', 'Включить все автоматы'],
        ['Установить новый', 'Вернуть старый предохранитель', 'Оставить гнездо пустым'],
        ['Проверить питание', 'Снова отключить линию', 'Оставить щиток открытым']
      ],
      temporary: [
        ['Изолировать линию', 'Подать питание', 'Коснуться контакта'],
        ['Закрепить контакт', 'Замкнуть оголённые провода', 'Включить линию без проверки']
      ]
    }
  };
  const chooseRepairAction = (choice: string) => {
    if (choice !== currentRepairAction) {
      onNotice('Это не подходит для текущего этапа. Осмотри неисправность и выбери безопасное действие.');
      return;
    }
    performRepairStep();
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
      {selected === 'maintenance' ? <div className="owner-object-card maintenance-card"><button className="owner-card-close" onClick={()=>{setRepairSession(null);setSelected(null);}} aria-label="Закрыть">×</button><small>МОТЕЛЬ · ТЕХНИЧЕСКОЕ ОБСЛУЖИВАНИЕ</small>{repairSession ? <><b>{repairLabels[repairSession.system]} · {repairSession.mode === 'temporary' ? 'временная починка' : 'полный ремонт'}</b><div className={'repair-workbench repair-'+repairSession.system}><div className="repair-machine"><i/><b/><em/><span>{repairSession.system === 'heating' ? 'BOILER' : repairSession.system === 'plumbing' ? 'WATER LINE' : 'POWER'}</span></div><div className="repair-progress"><span>ЭТАП {repairSession.step + 1} / {repairSession.mode === 'temporary' ? 2 : 4}</span><i><em style={{width:((repairSession.step + 1) / (repairSession.mode === 'temporary' ? 2 : 4) * 100)+'%'}}/></i></div><p>{currentRepairStep}</p><div className="repair-choice-list" role="group" aria-label="Выбери действие для ремонта">{repairChoices[repairSession.system][repairSession.mode][repairSession.step].map(choice => <button key={choice} className={choice === currentRepairAction ? 'repair-action repair-choice-correct' : 'repair-action'} onClick={() => chooseRepairAction(choice)}>{choice}</button>)}</div><button className="repair-cancel" onClick={()=>setRepairSession(null)}>Прервать работу</button></div></> : <><b>Состояние систем</b><p>Выбери оборудование. Ремонт выполняется прямо здесь: отключи систему, устрани неисправность и проверь результат.</p>{([{id:'heating',label:'Отопление',cost:MAINTENANCE_REPAIR_COST.heating},{id:'plumbing',label:'Водопровод',cost:MAINTENANCE_REPAIR_COST.plumbing},{id:'electrical',label:'Электрика',cost:MAINTENANCE_REPAIR_COST.electrical}] as const).map(system=>{const condition=game.maintenance[system.id];return <div className="maintenance-row" key={system.id}><div><b>{system.label}</b><span>{condition}% · {condition<50?'требует ремонта':condition<80?'изношено':'исправно'}</span><small className="maintenance-symptom">{getMaintenanceSymptom(system.id, condition)}</small><i><em style={{width:condition+'%'}}/></i></div><div className="maintenance-actions"><button disabled={condition>=100||game.money<MAINTENANCE_PATCH_COST[system.id]} onClick={()=>startRepair(system.id,'temporary')}>ВРЕМЕННО · ${MAINTENANCE_PATCH_COST[system.id]} <small>+15% · {MAINTENANCE_PATCH_MINUTES} МИН</small></button><button disabled={condition>=100||game.money<system.cost} onClick={()=>startRepair(system.id,'full')}>ПОЛНЫЙ · ${system.cost} <small>+45% · {MAINTENANCE_REPAIR_MINUTES} МИН</small></button></div></div>;})}</>}</div> : details && <div className="owner-object-card">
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

export default OwnerRoomScene;
