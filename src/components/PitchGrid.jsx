import { CONFIG } from '../utils/scenarios';
import { useLanguage } from '../hooks/useLanguage';
import './PitchGrid.css';

function isSamePosition(pos1, pos2) {
    return pos1.row === pos2.row && pos1.col === pos2.col;
}

function positionInList(pos, list) {
    return list.some(p => isSamePosition(p, pos));
}

export function PitchGrid({
    scenario,
    selectedAttackerAssists,
    selectedDefenderAssists,
    onToggleAttackerAssist,
    onToggleDefenderAssist,
    disabled
}) {
    const { t } = useLanguage();
    const cells = [];

    for (let row = 0; row < CONFIG.gridSize; row++) {
        for (let col = 0; col < CONFIG.gridSize; col++) {
            const pos = { row, col };
            let content = null;
            let cellClass = 'pitch-cell';
            let onClick = null;

            if (isSamePosition(pos, scenario.attacker.position)) {
                content = <div className="player-token attacker main">{scenario.attacker.baseST}</div>;
                cellClass += ' highlight';
            } else if (isSamePosition(pos, scenario.defender.position)) {
                content = <div className="player-token defender main">{scenario.defender.baseST}</div>;
                cellClass += ' highlight';
            } else if (positionInList(pos, scenario.attackerTeamPlayers)) {
                const isSelected = positionInList(pos, selectedAttackerAssists);
                content = (
                    <div className={`player-token attacker-team ${isSelected ? 'selected' : ''}`}>
                        {isSelected ? '✓' : '?'}
                    </div>
                );
                cellClass += ' clickable';
                if (!disabled) {
                    onClick = () => onToggleAttackerAssist(pos);
                }
            } else if (positionInList(pos, scenario.defenderTeamPlayers)) {
                const isSelected = positionInList(pos, selectedDefenderAssists);
                content = (
                    <div className={`player-token defender-team ${isSelected ? 'selected' : ''}`}>
                        {isSelected ? '✓' : '?'}
                    </div>
                );
                cellClass += ' clickable';
                if (!disabled) {
                    onClick = () => onToggleDefenderAssist(pos);
                }
            }

            cells.push(
                <div
                    key={`${row}-${col}`}
                    className={cellClass}
                    onClick={onClick}
                >
                    {content}
                </div>
            );
        }
    }

    return (
        <div className="pitch-container">
            <div className="pitch-instructions">
                <p dangerouslySetInnerHTML={{ __html: t('pitch_instr') }} />
                <p className="hint">{t('pitch_hint')}</p>
            </div>
            <div className="pitch-grid">
                {cells}
            </div>
            <div className="pitch-legend">
                <div className="legend-item attacker">
                    <span className="legend-token"></span>
                    <span>{t('legend_atk')} ({t('st_base')} {scenario.attacker.baseST})</span>
                </div>
                <div className="legend-item defender">
                    <span className="legend-token"></span>
                    <span>{t('legend_def')} ({t('st_base')} {scenario.defender.baseST})</span>
                </div>
                <div className="legend-item attacker-team">
                    <span className="legend-token"></span>
                    <span>{t('legend_atk_team')}</span>
                </div>
                <div className="legend-item defender-team">
                    <span className="legend-token"></span>
                    <span>{t('legend_def_team')}</span>
                </div>
            </div>
        </div>
    );
}
