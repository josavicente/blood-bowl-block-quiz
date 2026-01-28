import { useLanguage } from '../hooks/useLanguage';
import './StrengthDisplay.css';

export function StrengthDisplay({ scenario, selectedAttackerAssists, selectedDefenderAssists }) {
    const { t } = useLanguage();
    const attackerEffective = scenario.attacker.baseST + selectedAttackerAssists.length;
    const defenderEffective = scenario.defender.baseST + selectedDefenderAssists.length;

    return (
        <div className="strength-display">
            <div className="strength-card attacker-card">
                <span className="strength-label">{t('st_label_atk')}</span>
                <span className="strength-base attacker">{t('st_base')} {scenario.attacker.baseST}</span>
                <span className="strength-assists">
                    {selectedAttackerAssists.length > 0 && `+${selectedAttackerAssists.length} ${selectedAttackerAssists.length === 1 ? t('st_assist') : t('st_assists')}`}
                </span>
                <span className="strength-total">= {attackerEffective}</span>
            </div>

            <div className="vs-badge">VS</div>

            <div className="strength-card defender-card">
                <span className="strength-label">{t('st_label_def')}</span>
                <span className="strength-base defender">{t('st_base')} {scenario.defender.baseST}</span>
                <span className="strength-assists">
                    {selectedDefenderAssists.length > 0 && `+${selectedDefenderAssists.length} ${selectedDefenderAssists.length === 1 ? t('st_assist') : t('st_assists')}`}
                </span>
                <span className="strength-total">= {defenderEffective}</span>
            </div>
        </div>
    );
}
