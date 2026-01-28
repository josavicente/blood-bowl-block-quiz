import { useLanguage } from '../hooks/useLanguage';
import './AnswerSection.css';

export function AnswerSection({
    selectedDice,
    setSelectedDice,
    selectedChooser,
    setSelectedChooser,
    canSubmit,
    onSubmit
}) {
    const { t } = useLanguage();

    return (
        <section className="answer-section">
            <h3>{t('how_many_dice')}</h3>
            <div className="dice-buttons">
                {[3, 2, 1].map(dice => (
                    <button
                        key={dice}
                        className={`dice-btn ${selectedDice === dice ? 'selected' : ''}`}
                        onClick={() => setSelectedDice(dice)}
                    >
                        <span className="dice-number">{dice}</span>
                        <span className="dice-label">{dice === 1 ? t('dice_unit') : t('dice_plural')}</span>
                    </button>
                ))}
            </div>

            <div className="chooser-section">
                <h3>{t('who_chooses')}</h3>
                <div className="chooser-buttons">
                    <button
                        className={`chooser-btn ${selectedChooser === 'attacker' ? 'selected' : ''}`}
                        onClick={() => setSelectedChooser('attacker')}
                    >
                        <span className="chooser-icon">⚔️</span>
                        <span>{t('legend_atk')}</span>
                    </button>
                    <button
                        className={`chooser-btn ${selectedChooser === 'defender' ? 'selected' : ''}`}
                        onClick={() => setSelectedChooser('defender')}
                    >
                        <span className="chooser-icon">🛡️</span>
                        <span>{t('legend_def')}</span>
                    </button>
                </div>
            </div>

            <button
                className="submit-btn"
                disabled={!canSubmit}
                onClick={onSubmit}
            >
                {t('btn_submit')}
            </button>
        </section>
    );
}
