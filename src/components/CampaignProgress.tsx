import type { GameState } from '../game/engine';
import { getCampaignProgress } from '../game/campaign';

export default function CampaignProgress({ game }: { game: GameState }) {
  const progress = getCampaignProgress(game);
  const percentage = Math.round(progress.completed / progress.total * 100);
  return <section className="campaign-file">
    <div className="campaign-heading">
      <span>CASE FILE · ROUTE 9</span>
      <b>{progress.completed} / {progress.total} ЭТАПОВ</b>
    </div>
    {progress.activeChapter ? <>
      <div className="campaign-current">
        <small>ТЕКУЩАЯ ГЛАВА</small>
        <h2>{progress.activeChapter.title}</h2>
        <p>{progress.activeChapter.summary}</p>
        <div className="campaign-objective">
          <small>СЛЕДУЮЩАЯ ЦЕЛЬ</small>
          <b>{progress.activeChapter.objective}</b>
        </div>
      </div>
    </> : <div className="campaign-current">
      <small>ТЕКУЩАЯ ГЛАВА</small>
      <h2>Пока всё, что можно узнать, найдено.</h2>
      <p>Эта часть истории завершена. Продолжение кампании ещё впереди.</p>
    </div>}
    <div className="campaign-progress-track" role="progressbar" aria-label="Прогресс сюжетной кампании" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}>
      <span style={{ width: percentage + '%' }}/>
    </div>
    <ol className="campaign-chapters">
      {progress.chapters.map(chapter => <li className={'campaign-chapter ' + chapter.status} key={chapter.id}>
        <span className="campaign-chapter-mark">{chapter.status === 'complete' ? '✓' : chapter.status === 'active' ? '•' : '—'}</span>
        <div><b>{chapter.title}</b><small>{chapter.status === 'complete' ? 'ЗАВЕРШЕНО' : chapter.status === 'active' ? 'В РАБОТЕ' : 'ПОКА НЕДОСТУПНО'}</small></div>
      </li>)}
    </ol>
  </section>;
}
