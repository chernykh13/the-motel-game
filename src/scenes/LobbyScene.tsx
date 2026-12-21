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
      <image href="/assets/backgrounds/reception-pixel.svg" x="0" y="0" width="360" height="640" preserveAspectRatio="none"/>
      <g className={`lobby-guest${hasGuest ? " waiting" : ""}${hasGuest ? " mood-" + guestMood : ""}${suspicious && hasGuest ? " suspicious" : ""}`}>
        <ellipse cx="180" cy="420" rx="47" ry="7" fill="#080807" opacity=".65"/>
        <image href={guestId === 'bell' ? (guestMood !== 'neutral' ? '/assets/characters/mr-bell-pixel-guarded.svg' : '/assets/characters/mr-bell-pixel-neutral.svg') : guestId === 'miller' ? (guestMood === 'wary' ? '/assets/characters/thomas-miller-pixel-wary.svg' : '/assets/characters/thomas-miller-pixel-neutral.svg') : guestId === 'june' ? '/assets/characters/june-holloway-pixel.svg' : guestId === 'frank' ? '/assets/characters/frank-dwyer-pixel.svg' : guestId === 'nora' ? '/assets/characters/nora-whitcomb-pixel.svg' : guestId === 'silas' ? '/assets/characters/silas-reed-pixel.svg' : (guestMood === 'wary' ? '/assets/characters/evelyn-harper-pixel-wary.svg' : '/assets/characters/evelyn-harper-pixel-neutral.svg')} x="130" y="205" width="100" height="220" preserveAspectRatio="xMidYMax meet" role="img" aria-label={guestId === 'june' ? 'Джун Холлоуэй у стойки регистрации' : guestId === 'frank' ? 'Фрэнк Двайер у стойки регистрации' : guestId === 'nora' ? 'Нора Уиткомб у стойки регистрации' : guestId === 'bell' ? 'Мистер Белл у стойки регистрации' : guestId === 'miller' ? 'Томас Миллер у стойки регистрации' : 'Эвелин Харпер у стойки регистрации'}/>
        {suspicious && hasGuest && <g className={`guest-anomaly guest-anomaly-${guestId ?? 'unknown'}`} aria-hidden="true">
          {guestId === 'bell' && <g>
            <path d="M169 288Q174 283 179 288M191 288Q196 283 201 288" fill="none" stroke="#e0d7c1" strokeWidth="1.2" opacity=".8"/>
            <ellipse cx="174" cy="291" rx="1.2" ry="3.1" fill="#080b0a"/><ellipse cx="196" cy="291" rx="1.2" ry="3.1" fill="#080b0a"/>
            <path d="M169 288L179 288M191 288L201 288" stroke="#d8d0bc" strokeWidth=".6" opacity=".5"/>
          </g>}
          {guestId === 'june' && <g>
            <path d="M170 290Q175 286 180 290M190 290Q195 286 200 290" fill="none" stroke="#d9d0bd" strokeWidth="1.1"/>
            <path d="M174 293L173 297M196 293L197 297" stroke="#c8d0c4" strokeWidth="1.2" opacity=".85"/>
            <path d="M173 315Q180 321 188 315" fill="none" stroke="#211617" strokeWidth="1.7" opacity=".85"/>
            <path d="M173 318Q180 324 188 318" fill="none" stroke="#b77c72" strokeWidth=".8" opacity=".5"/>
          </g>}
          {guestId === 'nora' && <g>
            <ellipse cx="173" cy="291" rx="3.4" ry="2.1" fill="none" stroke="#e4d7bf" strokeWidth="1.1"/>
            <ellipse cx="196" cy="291" rx="3.4" ry="2.1" fill="none" stroke="#e4d7bf" strokeWidth="1.1"/>
            <circle cx="173" cy="291" r="1.1" fill="#080a09"/><circle cx="196" cy="291" r="1.1" fill="#080a09"/>
            <path d="M180 297L180 309" stroke="#d5c6ad" strokeWidth=".7" opacity=".35"/>
          </g>}
          {guestId === 'silas' && <g>
            <path d="M170 285Q175 281 180 285M190 285Q195 281 200 285" fill="none" stroke="#dce2d3" strokeWidth="1.2"/>
            <ellipse cx="175" cy="288" rx="1.5" ry="3.8" fill="#080b09"/><ellipse cx="195" cy="288" rx="1.5" ry="3.8" fill="#080b09"/>
            <path d="M171 315Q180 311 189 315" fill="none" stroke="#080b09" strokeWidth="2" opacity=".9"/>
          </g>}
        </g>}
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
