import { useLanguage } from '../hooks/useLanguage';
import './RulesBar.css';

export function RulesBar() {
    const { t } = useLanguage();
    return (
        <section className="rules-summary">
            <h2>{t('quick_rules')}</h2>
            <div className="rules-grid">
                <div className="rule-item">
                    <span className="dice-count">1</span>
                    <span className="rule-text">{t('rule_equal')}</span>
                </div>
                <div className="rule-item">
                    <span className="dice-count">2</span>
                    <span className="rule-text">{t('rule_stronger')}</span>
                </div>
                <div className="rule-item">
                    <span className="dice-count">3</span>
                    <span className="rule-text">{t('rule_double')}</span>
                </div>
            </div>
        </section>
    );
}
