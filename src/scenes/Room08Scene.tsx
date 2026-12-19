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

export default Room08Scene;
