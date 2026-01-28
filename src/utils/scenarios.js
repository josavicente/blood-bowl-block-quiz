/**
 * Scenario generation utilities for Blood Bowl blocking quiz
 */

const CONFIG = {
    gridSize: 5,
    strengthRange: { min: 2, max: 6 },
    maxAssists: 3
};

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getAdjacentPositions(pos) {
    const adjacent = [];
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const newRow = pos.row + dr;
            const newCol = pos.col + dc;
            if (newRow >= 0 && newRow < CONFIG.gridSize && newCol >= 0 && newCol < CONFIG.gridSize) {
                adjacent.push({ row: newRow, col: newCol });
            }
        }
    }
    return adjacent;
}

function isSamePosition(pos1, pos2) {
    return pos1.row === pos2.row && pos1.col === pos2.col;
}

function positionInList(pos, list) {
    return list.some(p => isSamePosition(p, pos));
}

export function calculateBlockDice(attackerST, defenderST) {
    let dice, chooser;

    if (attackerST > defenderST * 2) {
        dice = 3;
        chooser = 'attacker';
    } else if (attackerST > defenderST) {
        dice = 2;
        chooser = 'attacker';
    } else if (attackerST === defenderST) {
        dice = 1;
        chooser = 'attacker';
    } else if (defenderST > attackerST * 2) {
        dice = 3;
        chooser = 'defender';
    } else {
        dice = 2;
        chooser = 'defender';
    }

    return { dice, chooser };
}

export function generateScenario(fixedPlayerCount = null) {
    const attackerPos = { row: 2, col: 2 };
    const adjacentPositions = getAdjacentPositions(attackerPos);
    const defenderPos = adjacentPositions[Math.floor(Math.random() * adjacentPositions.length)];

    const attackerST = randomInt(CONFIG.strengthRange.min, CONFIG.strengthRange.max);
    const defenderST = randomInt(CONFIG.strengthRange.min, CONFIG.strengthRange.max);

    const defenderAdjacent = getAdjacentPositions(defenderPos);
    const potentialAttackerAssistPoss = defenderAdjacent.filter(
        pos => !isSamePosition(pos, attackerPos)
    );

    const attackerAdjacent = getAdjacentPositions(attackerPos);

    const usedPositions = [attackerPos, defenderPos];

    const attackerTeamPlayers = [];
    const defenderTeamPlayers = [];

    // same number for each team as requested
    const numToPlace = fixedPlayerCount !== null ? fixedPlayerCount : randomInt(1, 3);

    // place attacker team
    for (let i = 0; i < numToPlace; i++) {
        const available = potentialAttackerAssistPoss.filter(p => !positionInList(p, usedPositions));
        if (available.length > 0) {
            const pos = available[Math.floor(Math.random() * available.length)];
            attackerTeamPlayers.push({ position: pos, id: `a${i}` });
            usedPositions.push(pos);
        }
    }

    // place defender team
    const potentialDefenderAssistPoss = attackerAdjacent.filter(p => !positionInList(p, usedPositions));
    for (let i = 0; i < numToPlace; i++) {
        const available = potentialDefenderAssistPoss.filter(p => !positionInList(p, usedPositions));
        if (available.length > 0) {
            const pos = available[Math.floor(Math.random() * available.length)];
            defenderTeamPlayers.push({ position: pos, id: `d${i}` });
            usedPositions.push(pos);
        }
    }

    const attackerAssists = [];
    const attackerBlocked = [];
    for (const player of attackerTeamPlayers) {
        const adj = getAdjacentPositions(player.position);
        const isBlocked = defenderTeamPlayers.some(def => positionInList(def.position, adj));
        if (isBlocked) attackerBlocked.push(player);
        else attackerAssists.push(player);
    }

    const defenderAssists = [];
    const defenderBlocked = [];
    for (const player of defenderTeamPlayers) {
        const adj = getAdjacentPositions(player.position);
        const isBlocked = attackerTeamPlayers.some(atk => positionInList(atk.position, adj));
        if (isBlocked) defenderBlocked.push(player);
        else defenderAssists.push(player);
    }

    const effectiveAtkST = attackerST + attackerAssists.length;
    const effectiveDefST = defenderST + defenderAssists.length;
    const { dice, chooser } = calculateBlockDice(effectiveAtkST, effectiveDefST);

    return {
        attacker: { position: attackerPos, baseST: attackerST, assists: attackerAssists.length, effectiveST: effectiveAtkST },
        defender: { position: defenderPos, baseST: defenderST, assists: defenderAssists.length, effectiveST: effectiveDefST },
        attackerAssists: attackerAssists.map(p => p.position),
        defenderAssists: defenderAssists.map(p => p.position),
        attackerBlocked: attackerBlocked.map(p => p.position),
        defenderBlocked: defenderBlocked.map(p => p.position),
        attackerTeamPlayers: attackerTeamPlayers.map(p => p.position),
        defenderTeamPlayers: defenderTeamPlayers.map(p => p.position),
        correctDice: dice,
        correctChooser: chooser
    };
}

export function getExplanation(scenario, t) {
    const lines = [];

    if (scenario.attackerTeamPlayers.length > 0) {
        lines.push(t('expl_atk_team', { n: scenario.attackerTeamPlayers.length }));
        lines.push(`• ${scenario.attackerAssists.length} ${t('expl_can_assist')}`);
        if (scenario.attackerBlocked.length > 0) {
            lines.push(`• ${scenario.attackerBlocked.length} ${t('expl_blocked')}`);
        }
    }

    if (scenario.defenderTeamPlayers.length > 0) {
        lines.push(t('expl_def_team', { n: scenario.defenderTeamPlayers.length }));
        lines.push(`• ${scenario.defenderAssists.length} ${t('expl_can_assist')}`);
        if (scenario.defenderBlocked.length > 0) {
            lines.push(`• ${scenario.defenderBlocked.length} ${t('expl_blocked')}`);
        }
    }

    const aST = scenario.attacker.effectiveST;
    const dST = scenario.defender.effectiveST;

    lines.push('');
    lines.push(t('expl_final_atk', { base: scenario.attacker.baseST, assists: scenario.attacker.assists, total: aST }));
    lines.push(t('expl_final_def', { base: scenario.defender.baseST, assists: scenario.defender.assists, total: dST }));
    lines.push('');

    if (aST > dST * 2) {
        lines.push(t('expl_3dice_atk', { a: aST, d2: dST * 2, d: dST }));
    } else if (aST > dST) {
        lines.push(t('expl_2dice_atk'));
    } else if (aST === dST) {
        lines.push(t('expl_1die'));
    } else if (dST > aST * 2) {
        lines.push(t('expl_3dice_def', { d: dST, a2: aST * 2, a: aST }));
    } else {
        lines.push(t('expl_2dice_def'));
    }

    return lines.join('\n');
}

export { CONFIG };
