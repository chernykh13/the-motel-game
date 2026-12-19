import { useEffect, useRef, useState } from 'react';
import { BookOpen, Camera, FileText, Moon, Phone, Save, ShieldAlert, Sun, Wallet, X, ArrowLeft, ArrowRight, ArrowUpRight, DoorOpen } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import AmbientAudio from './components/AmbientAudio';
import LobbyScene from './scenes/LobbyScene';
import CameraRoom from './scenes/CameraRoom';
import CorridorScene from './scenes/CorridorScene';
import ParkingScene from './scenes/ParkingScene';
import ScenePortals from './scenes/ScenePortals';
import { BookOpen, Camera, FileText, Moon, Phone, Save, ShieldAlert, Sun, Wallet, X, ArrowLeft, ArrowRight, ArrowUpRight, DoorOpen } from 'lucide-react';
import {
  STORAGE_KEY, createInitialState, advanceShift, advanceDayTime, advanceNightTime, appendJournal, cleanRoom, formatNightTime, inspectGuest, questionGuestAboutObservation, pressGuestContradiction, getGuestRequest, resolveGuestRequest, getRoomServiceIssue, resolveRoomServiceIssue, getResidentForRoom, getResidentDialogue, resolveResidentConversation, getResidentCorridorRoom, resolveResidentCorridorEncounter, isRoomLightOn, toggleRoomLight, checkResidentRoomDoor,
  loadGame, resolveGuest, resolveNightEvent, resolveGuestNightIncident, resolveMaintenanceNightEvent, resolveConfessionEcho, isRegularGuest, serializeGame, verifyGuestDocuments, washLaundry, LAUNDRY_WASH_MINUTES, getShiftForecast, getLastShiftReport, getActiveNightEvent, resolveRoom08NightEvent, repairMaintenance, MAINTENANCE_REPAIR_COST, MAINTENANCE_PATCH_COST, ROOM_CLEANING_MINUTES, MAINTENANCE_PATCH_MINUTES, MAINTENANCE_REPAIR_MINUTES, getMaintenanceWarnings, isCameraSignalLost, type MaintenanceSystem,
  discoverEvidence, inspectRoom08, inspectCamera, recordCameraFigure, recordResidentMovement, recordResidentCorridorMovement, takeInventoryItem, useInventoryItem, canUseInventoryItem, resolvePhoneWhisper, guestGreeting, guestDocumentAssessment, confrontGuestLie, type Evidence, type Entry, type GameState, type InventoryItem, type RoomServiceIssue
} from '../game/engine';
import ScenePortals from './ScenePortals';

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

export default GuestRoomScene;
