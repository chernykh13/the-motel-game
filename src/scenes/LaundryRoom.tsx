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

export default LaundryRoom;
