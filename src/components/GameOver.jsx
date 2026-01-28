import { useLanguage } from '../hooks/useLanguage';
import './GameOver.css';

function getMessage(percentage, t) {
    if (percentage === 100) return t('msg_perfect');
    if (percentage >= 80) return t('msg_great');
    if (percentage >= 60) return t('msg_good');
    if (percentage >= 40) return t('msg_not_bad');
    return t('msg_keep_trying');
}

export function GameOver({ score, total, onRestart, onViewScoreboard }) {
    const { t } = useLanguage();
    const percentage = Math.round((score / total) * 100);

    return (
        <div className="game-over-overlay">
            <div className="game-over-card">
                <h2>{t('game_over_title')}</h2>
                <div className="final-score">
                    <span className="final-score-value">{score}</span>
                    <span className="final-score-label">/ {total} {t('game_over_correct')}</span>
                </div>
                <div className="final-percentage">{percentage}%</div>
                <p className="final-message">{getMessage(percentage, t)}</p>
                <div className="game-over-buttons">
                    <button className="restart-btn" onClick={onRestart}>
                        {t('btn_restart')}
                    </button>
                    <button className="scoreboard-btn" onClick={onViewScoreboard}>
                        {t('btn_view_scoreboard')}
                    </button>
                </div>
            </div>
        </div>
    );
}
