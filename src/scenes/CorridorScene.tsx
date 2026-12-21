import { useState } from 'react';
import ScenePortals from './ScenePortals';
import { getResidentCorridorRoom, getRoomServiceIssue, type GameState, type InventoryItem } from '../game/engine';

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
      <img className="corridor-art" src="/assets/backgrounds/corridor-last-elevator.svg" alt="" aria-hidden="true"/>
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

export default CorridorScene;
