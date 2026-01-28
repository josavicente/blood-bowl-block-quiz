import { useLanguage } from '../hooks/useLanguage';
import './Feedback.css';

export function Feedback({ isCorrect, explanation, onNext }) {
    const { t } = useLanguage();

    return (
        <div className="feedback-overlay">
            <div className={`feedback-card ${isCorrect ? 'correct' : 'incorrect'}`}>
                <div className="feedback-icon">{isCorrect ? '✓' : '✗'}</div>
                <h3 className="feedback-title">{isCorrect ? t('feedback_correct') : t('feedback_incorrect')}</h3>
                <pre className="feedback-explanation">{explanation}</pre>
                <button className="next-btn" onClick={onNext}>
                    {t('btn_next')}
                </button>
            </div>
        </div>
    );
}
