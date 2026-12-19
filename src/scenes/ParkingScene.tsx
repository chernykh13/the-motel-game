import { useState } from 'react';
import ScenePortals from './ScenePortals';
import { type Evidence, type GameState, type InventoryItem } from '../game/engine';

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

export default ParkingScene;
