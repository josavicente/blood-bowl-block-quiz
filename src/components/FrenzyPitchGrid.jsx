import './FrenzyPitchGrid.css';

function positionsEqual(a, b) {
    return a?.row === b?.row && a?.col === b?.col;
}

function positionInList(pos, list) {
    return list.some(item => positionsEqual(item, pos));
}

function buildPlayerMap(scenario, preview) {
    const map = new Map();
    const overrides = preview?.playersById;
    const removed = preview?.removed;

    if (scenario?.attacker) {
        const attacker = overrides?.get(scenario.attacker.id) || scenario.attacker;
        if (!removed?.has(attacker.id)) {
        map.set(`${attacker.position.row}-${attacker.position.col}`, {
            ...attacker,
            team: 'attacker',
            role: 'main'
        });
        }
    }

    if (scenario?.defender) {
        const defender = overrides?.get(scenario.defender.id) || scenario.defender;
        if (!removed?.has(defender.id)) {
        map.set(`${defender.position.row}-${defender.position.col}`, {
            ...defender,
            team: 'defender',
            role: 'main'
        });
        }
    }

    scenario?.attackerTeamPlayers?.forEach(player => {
        const resolved = overrides?.get(player.id) || player;
        if (removed?.has(resolved.id)) return;
        map.set(`${resolved.position.row}-${resolved.position.col}`, {
            ...resolved,
            team: 'attacker',
            role: 'support'
        });
    });

    scenario?.defenderTeamPlayers?.forEach(player => {
        const resolved = overrides?.get(player.id) || player;
        if (removed?.has(resolved.id)) return;
        map.set(`${resolved.position.row}-${resolved.position.col}`, {
            ...resolved,
            team: 'defender',
            role: 'support'
        });
    });

    return map;
}

export function FrenzyPitchGrid({ scenario, selection, preview, playerLabels, onSelectCell }) {
    const gridSize = scenario?.board?.gridSize || 5;
    const playerMap = buildPlayerMap(scenario, preview);
    const cells = [];
    const hasOffboard = selection?.validOffboardPositions?.length > 0;
    const minCol = hasOffboard ? -1 : 0;
    const maxCol = hasOffboard ? gridSize : gridSize - 1;
    const gridCols = maxCol - minCol + 1;

    for (let row = 0; row < gridSize; row += 1) {
        for (let col = minCol; col <= maxCol; col += 1) {
            const pos = { row, col, offboard: col < 0 || col >= gridSize };
            const key = `${row}-${col}`;
            const player = playerMap.get(key);
            let cellClass = 'frenzy-cell';
            const isOffboardCell = pos.offboard;

            const isSelectedBlocker = player && selection?.selectedBlockerId === player.id;
            const isSelectedTarget = player && selection?.selectedTargetId === player.id;
            const isSelectedPush = selection?.selectedPushDestination && positionsEqual(selection.selectedPushDestination, pos);
            const isSelectedOffboard = selection?.selectedPushDestination?.offboard && positionsEqual(selection.selectedPushDestination, pos);

            const isValidTarget = player && player.team === 'defender' && positionInList(player.position, selection?.validTargets || []);
            const isValidPush = positionInList(pos, selection?.validPushSquares || []);
            const isValidOffboard = positionInList(pos, selection?.validOffboardPositions || []);

            if (isSelectedBlocker) cellClass += ' selected-blocker';
            if (isSelectedTarget) cellClass += ' selected-target';
            if (isSelectedPush) cellClass += ' selected-push';
            if (isSelectedOffboard) cellClass += ' selected-push';
            if (selection?.step === 'target' && isValidTarget) cellClass += ' valid-target';
            if ((selection?.step === 'push1' || selection?.step === 'push2') && isValidPush) cellClass += ' valid-push';
            if ((selection?.step === 'push1' || selection?.step === 'push2') && isValidOffboard) cellClass += ' valid-offboard';
            if (isOffboardCell) cellClass += ' offboard-cell';

            const isClickableBlocker = player && player.team === 'attacker';
            const isClickableTarget = isValidTarget;
            const isClickablePush = isValidPush || isValidOffboard;

            if (
                (selection?.step === 'blocker' && isClickableBlocker) ||
                (selection?.step === 'target' && (isClickableTarget || isClickableBlocker)) ||
                ((selection?.step === 'push1' || selection?.step === 'push2') && (isClickablePush || isClickableBlocker))
            ) {
                cellClass += ' clickable';
            }

            cells.push(
                <button
                    type="button"
                    key={key}
                    className={cellClass}
                    onClick={() => onSelectCell?.({ player, position: pos })}
                >
                    {player && !isOffboardCell ? (
                        <div
                            className={`frenzy-token ${player.team} ${player.role} ${
                                scenario?.ballCarrier?.id === player.id ? 'ball-carrier' : ''
                            }`}
                        >
                            <span className="player-label">
                                {playerLabels?.get(player.id) || player.id}
                            </span>
                            {player.baseST}
                        </div>
                    ) : isOffboardCell ? (
                        <span className="offboard-label">OUT</span>
                    ) : (
                        <span className="frenzy-empty" />
                    )}
                    {!isOffboardCell && (
                        <span className="cell-coord">{`R${row + 1}C${col + 1}`}</span>
                    )}
                </button>
            );
        }
    }

    return (
        <div className="frenzy-pitch">
            <div
                className="frenzy-grid"
                style={{
                    '--frenzy-grid-size': gridCols,
                    '--frenzy-grid-cols': gridCols,
                    '--frenzy-grid-rows': gridSize
                }}
            >
                {cells}
            </div>
        </div>
    );
}
