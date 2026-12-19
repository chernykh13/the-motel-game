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

export default

export default WorldExits;
