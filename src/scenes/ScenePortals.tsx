import { DoorOpen, ArrowUpRight } from 'lucide-react';

function ScenePortals({ exits, onNavigate }: { exits: { id: string; label: string; side: 'left'|'right' }[]; onNavigate: (target: string) => void }) {
  return <div className="scene-portals" aria-label="Двери и проходы">{exits.map(exit=><button key={exit.id} className={`scene-portal portal-${exit.side}`} onClick={()=>onNavigate(exit.id)}><DoorOpen size={15}/><span>{exit.label}</span><ArrowUpRight size={12}/></button>)}</div>;
}

export default ScenePortals;
