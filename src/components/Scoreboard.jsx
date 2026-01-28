import { useState, useEffect } from 'react';
import { getHistory, getStats, clearHistory } from '../utils/storage';
import { useLanguage } from '../hooks/useLanguage';
import './Scoreboard.css';

export function Scoreboard() {
    const { t, lang } = useLanguage();
    const [history, setHistory] = useState([]);
    const [stats, setStats] = useState(null);

    useEffect(() => {
        setHistory(getHistory());
        setStats(getStats());
    }, []);

    const handleClear = () => {
        if (window.confirm(t('confirm_clear'))) {
            clearHistory();
            setHistory([]);
            setStats(getStats());
        }
    };

    const formatDate = (isoString) => {
        const date = new Date(isoString);
        return date.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="scoreboard">
            <h2 className="scoreboard-title">{t('sb_title')}</h2>

            {stats && stats.totalGames > 0 && (
                <div className="stats-grid">
                    <div className="stat-card best">
                        <span className="stat-label">{t('sb_best')}</span>
                        <span className="stat-value">{stats.bestPercentage}%</span>
                        <span className="stat-detail">{stats.bestScore}/{stats.bestTotal}</span>
                    </div>
                    <div className="stat-card average">
                        <span className="stat-label">{t('sb_average')}</span>
                        <span className="stat-value">{stats.averagePercentage}%</span>
                    </div>
                    <div className="stat-card total">
                        <span className="stat-label">{t('sb_total')}</span>
                        <span className="stat-value">{stats.totalGames}</span>
                    </div>
                </div>
            )}

            <div className="history-section">
                <div className="history-header">
                    <h3>{t('sb_history')}</h3>
                    {history.length > 0 && (
                        <button className="clear-btn" onClick={handleClear}>
                            {t('sb_clear')}
                        </button>
                    )}
                </div>

                {history.length === 0 ? (
                    <div className="empty-state">
                        <p>{t('sb_empty')}</p>
                        <p className="empty-hint">{t('sb_hint')}</p>
                    </div>
                ) : (
                    <div className="history-table-wrapper">
                        <table className="history-table">
                            <thead>
                                <tr>
                                    <th>{t('sb_th_date')}</th>
                                    <th>{t('sb_th_score')}</th>
                                    <th>{t('sb_th_perc')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {history.map((session, index) => (
                                    <tr key={session.id} className={index === 0 ? 'latest' : ''}>
                                        <td>{formatDate(session.date)}</td>
                                        <td>{session.score}/{session.total}</td>
                                        <td>
                                            <span className={`percentage ${session.percentage >= 80 ? 'high' : session.percentage >= 50 ? 'medium' : 'low'}`}>
                                                {session.percentage}%
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
