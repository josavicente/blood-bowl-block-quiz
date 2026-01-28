import { useLanguage } from '../hooks/useLanguage';
import './Header.css';

export function Header({ score, currentRound, totalRounds, view, onViewChange }) {
    const { lang, setLang, t } = useLanguage();

    return (
        <header className="header">
            <div className="header-left">
                <h1 className="logo">Blood Bowl<span>{t('logo_sub')}</span></h1>

                <div className="lang-switcher">
                    <button
                        className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
                        onClick={() => setLang('en')}
                    >
                        EN
                    </button>
                    <button
                        className={`lang-btn ${lang === 'es' ? 'active' : ''}`}
                        onClick={() => setLang('es')}
                    >
                        ES
                    </button>
                </div>
            </div>

            <nav className="nav-tabs">
                <button
                    className={`nav-tab ${view === 'quiz' ? 'active' : ''}`}
                    onClick={() => onViewChange('quiz')}
                >
                    {t('nav_quiz')}
                </button>
                <button
                    className={`nav-tab ${view === 'scoreboard' ? 'active' : ''}`}
                    onClick={() => onViewChange('scoreboard')}
                >
                    {t('nav_scoreboard')}
                </button>
            </nav>

            {view === 'quiz' && (
                <div className="score-display">
                    <div className="score-item">
                        <span className="score-label">{t('score_label')}</span>
                        <span className="score-value">{score}</span>
                    </div>
                    <div className="score-item">
                        <span className="score-label">{t('round_label')}</span>
                        <span className="score-value">{currentRound}</span>
                        <span className="score-total">/ {totalRounds}</span>
                    </div>
                </div>
            )}
        </header>
    );
}
