import { useLanguage } from '../hooks/useLanguage';
import './Header.css';

export function Header({ score, currentRound, totalRounds, view, onViewChange }) {
    const { lang, setLang, t } = useLanguage();

    return (
        <header className="header">
            <div className="header-row header-title">
                <h1 className="logo">Blood Bowl<span>{t('logo_sub')}</span></h1>
            </div>

            <div className="header-row header-controls">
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

                <nav className="nav-tabs">
                    <button
                        className={`nav-tab ${view === 'quiz' ? 'active' : ''}`}
                        onClick={() => onViewChange('quiz')}
                    >
                        {t('nav_quiz')}
                    </button>
                    <button
                        className={`nav-tab ${view === 'frenzy' ? 'active' : ''}`}
                        onClick={() => onViewChange('frenzy')}
                    >
                        {t('nav_frenzy')}
                        <span className="nav-badge">{t('nav_beta')}</span>
                    </button>
                    <button
                        className={`nav-tab ${view === 'scoreboard' ? 'active' : ''}`}
                        onClick={() => onViewChange('scoreboard')}
                    >
                        {t('nav_scoreboard')}
                    </button>
                </nav>
            </div>

            {view === 'quiz' && (
                <div className="header-row score-display">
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
