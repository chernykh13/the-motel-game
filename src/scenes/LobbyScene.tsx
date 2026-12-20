import { useState } from 'react';
import ScenePortals from './ScenePortals';
import './LobbyScene.css';

function LobbyScene({ time, night, hasGuest, guestId, suspicious, guestMood, onNotice, onGuest, onPhone, onBook, onNavigate }: { time: string; night: boolean; hasGuest: boolean; guestId: string | null; suspicious: boolean; guestMood: 'neutral' | 'wary' | 'guarded'; onNotice: (message: string) => void; onGuest: () => void; onPhone: () => void; onBook: () => void; onNavigate: (target: string) => void }) {
  const [activeObject, setActiveObject] = useState<string | null>(null);
  const objectInfo: Record<string, { title: string; hint: string; action: string }> = {
    window: { title: 'ОКНО', hint: night ? 'Дождь стучит по стеклу. За парковкой почти ничего не разобрать.' : 'Старая трасса 9 теряется за дождём.', action: 'Вглядеться наружу' },
    book: { title: 'КНИГА РЕГИСТРАЦИИ', hint: 'Потёртая книга учёта постояльцев лежит раскрытой на стойке.', action: 'Открыть книгу' },
    keys: { title: 'КЛЮЧИ ОТ НОМЕРОВ', hint: 'На крючках висят ключи от свободных комнат. Один крючок пуст.', action: 'Осмотреть ключи' },
    guest: { title: hasGuest ? 'ПОСТОЯЛЕЦ' : 'ПУСТАЯ СТОЙКА', hint: hasGuest ? 'Человек ждёт, пока ты закончишь свои дела.' : 'В холле никого нет. Слышен только дождь.', action: hasGuest ? 'Начать разговор' : 'Осмотреть холл' },
    phone: { title: 'ТЕЛЕФОН', hint: 'Старый аппарат соединён с междугородней линией.', action: 'Подойти к телефону' },
    office: { title: 'КОМНАТА ВЛАДЕЛЬЦА', hint: 'Дверь за стойкой ведёт в личную комнату прежнего хозяина. Он оставил там свои вещи.', action: 'Открыть дверь' }
  };
  const interact = (id: string) => {
    setActiveObject(null);
    if (id === 'window') onNotice(night ? 'За стеклом только дождь. На парковке никого не видно.' : 'Старая трасса 9 почти пуста. Дождь скрывает дальний поворот.');
    else if (id === 'book') onBook();
    else if (id === 'keys') onNotice('На крючках висят ключи от свободных номеров. Один крючок пуст.');
    else if (id === 'guest') { if (hasGuest) onGuest(); else onNotice('У стойки никого нет. В мотеле тихо.'); }
    else if (id === 'phone') onPhone();
    else if (id === 'office') onNavigate('owner-room');
  };
  const selectedObject = activeObject ? objectInfo[activeObject] : null;
  return <div className={`lobby-scene${night ? ' night' : ' evening'}`}>
    <svg viewBox="0 0 360 640" role="img" aria-label="Интерьер старого семейного мотеля: стойка регистрации, дождливое окно и тёплая лампа" preserveAspectRatio="xMidYMid slice">
      <image href="/assets/backgrounds/reception-portrait.svg" x="0" y="0" width="360" height="640" preserveAspectRatio="none"/>
      <g className={`lobby-guest${hasGuest ? " waiting" : ""}${hasGuest ? " mood-" + guestMood : ""}${suspicious && hasGuest ? " suspicious" : ""}}`}>
        <ellipse cx="180" cy="420" rx="47" ry="7" fill="#080807" opacity=".65"/>
        <image href={guestId === 'bell' ? (guestMood !== 'neutral' ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : guestId === 'miller' ? (guestMood === 'wary' ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : guestId === 'june' ? '/assets/characters/june-holloway.svg' : guestId === 'frank' ? '/assets/characters/frank-dwyer.svg' : guestId === 'nora' ? '/assets/characters/nora-whitcomb.svg' : guestId === 'silas' ? '/assets/characters/silas-reed.svg' : (guestMood === 'wary' ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} x="130" y="205" width="100" height="220" preserveAspectRatio="xMidYMax meet" role="img" aria-label={guestId === 'june' ? 'Джун Холлоуэй у стойки регистрации' : guestId === 'frank' ? 'Фрэнк Двайер у стойки регистрации' : guestId === 'nora' ? 'Нора Уиткомб у стойки регистрации' : guestId === 'bell' ? 'Мистер Белл у стойки регистрации' : guestId === 'miller' ? 'Томас Миллер у стойки регистрации' : 'Эвелин Харпер у стойки регистрации'}/>
        {suspicious && hasGuest && <g className="guest-anomaly" aria-hidden="true"><circle cx="169" cy="275" r="1.8" fill="#d9d0b4"/><circle cx="190" cy="275" r="1.8" fill="#d9d0b4"/><path d="M180 282 L180 293" stroke="#b9a98b" strokeWidth=".7" opacity=".45"/></g>}
      </g>
      <g transform="translate(264 22)">
        <rect width="72" height="30" rx="2" fill="#171714" stroke="#806a49"/>
        <text x="36" y="20" textAnchor="middle" fill="#c4a878" fontSize="13" fontFamily="monospace">{time}</text>
      </g>
      <g className="rain-streaks" opacity=".38" stroke="#c3d0ca" strokeWidth="1.5">
        <path d="M42 148L32 205M76 155L65 222M112 149L102 208M151 158L140 221M192 153L180 218M226 156L215 219M267 154L255 220M301 160L290 222"/>
      </g>
      <ellipse className="lamp-aura" cx="73" cy="403" rx="72" ry="66" fill="#e9b55b" opacity=".1"/>
      
    </svg>
    {(['window','book','keys','guest','phone','office'] as const).map(id => <button key={id} className={`scene-hotspot hotspot-${id}${activeObject === id ? ' selected' : ''}`} aria-label={objectInfo[id].title} aria-expanded={activeObject === id} onClick={() => { if (id === 'guest' || id === 'book' || id === 'phone' || id === 'office') interact(id); else setActiveObject(activeObject === id ? null : id); }}><span className="hotspot-pip"/>{activeObject === id && <span className="hotspot-tag">{objectInfo[id].title}</span>}</button>)}
    <ScenePortals exits={[{id:'rooms',label:'КОРИДОР',side:'left'},{id:'parking',label:'ВЫХОД НА ПАРКОВКУ',side:'right'}]} onNavigate={onNavigate}/>
    {selectedObject && activeObject && <div className={`scene-interaction scene-interaction-${activeObject}`} role="group" aria-label={selectedObject.title}>
      <button className="scene-interaction-close" aria-label="Закрыть" onClick={() => setActiveObject(null)}>×</button>
      <small>{selectedObject.title}</small><p>{selectedObject.hint}</p>
      <button className="scene-interaction-action" onClick={() => interact(activeObject)}>{selectedObject.action} <span>→</span></button>
    </div>}
  </div>;
}

export default LobbyScene;
