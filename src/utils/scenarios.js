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

/**
 * Frenzy Push scenario model
 * @typedef {Object} FrenzyScenario
 * @property {{ size: 'half'|'full', gridSize: number }} board
 * @property {{ id: string, position: { row: number, col: number }, baseST: number, skills: string[] }} attacker
 * @property {{ id: string, position: { row: number, col: number }, baseST: number, skills: string[] }} defender
 * @property {{ id: string, position: { row: number, col: number }, team: 'attacker'|'defender', skills: string[] }[]} attackerTeamPlayers
 * @property {{ id: string, position: { row: number, col: number }, team: 'attacker'|'defender', skills: string[] }[]} defenderTeamPlayers
 * @property {{ team: 'attacker'|'defender', id: string }} ballCarrier
 * @property {'adjacent-4'|'adjacent-8'|'box-2x2'} defenderBoxPattern
 */

export const FRENZY_BOARD_SIZES = {
    half: { size: 'half', gridSize: 5 },
    full: { size: 'full', gridSize: 11 }
};

export const FRENZY_DEFENDER_BOX_PATTERNS = ['adjacent-4', 'adjacent-8', 'box-2x2'];
export const FRENZY_ALLOWED_OUTCOMES = ['push'];
export const FRENZY_SKILLS = ['Frenzy'];

export function createFrenzyScenario({
    boardSize = 'half',
    defenderBoxPattern = 'adjacent-4',
    rules = {},
    attacker,
    defender,
    attackerTeamPlayers = [],
    defenderTeamPlayers = [],
    ballCarrier = { team: 'defender', id: defender?.id }
}) {
    const board = FRENZY_BOARD_SIZES[boardSize] || FRENZY_BOARD_SIZES.half;

    const scenario = {
        board,
        attacker: {
            ...attacker,
            team: 'attacker',
            skills: attacker?.skills || []
        },
        defender: {
            ...defender,
            team: 'defender',
            skills: defender?.skills || []
        },
        attackerTeamPlayers: attackerTeamPlayers.map(player => ({
            ...player,
            team: 'attacker',
            skills: player.skills || []
        })),
        defenderTeamPlayers: defenderTeamPlayers.map(player => ({
            ...player,
            team: 'defender',
            skills: player.skills || []
        })),
        ballCarrier,
        defenderBoxPattern,
        rules
    };

    return enforceFrenzyPushRules(scenario);
}

function getOrthogonalNeighbors(pos, gridSize) {
    const deltas = [
        { row: -1, col: 0 },
        { row: 1, col: 0 },
        { row: 0, col: -1 },
        { row: 0, col: 1 }
    ];

    return deltas
        .map(delta => ({ row: pos.row + delta.row, col: pos.col + delta.col }))
        .filter(p => p.row >= 0 && p.row < gridSize && p.col >= 0 && p.col < gridSize);
}

function getDiagonalNeighbors(pos, gridSize) {
    const deltas = [
        { row: -1, col: -1 },
        { row: -1, col: 1 },
        { row: 1, col: -1 },
        { row: 1, col: 1 }
    ];

    return deltas
        .map(delta => ({ row: pos.row + delta.row, col: pos.col + delta.col }))
        .filter(p => p.row >= 0 && p.row < gridSize && p.col >= 0 && p.col < gridSize);
}

function getAllAdjacentNeighbors(pos, gridSize) {
    return [
        ...getOrthogonalNeighbors(pos, gridSize),
        ...getDiagonalNeighbors(pos, gridSize)
    ];
}

function getAllNeighbors(pos, gridSize) {
    return [...getOrthogonalNeighbors(pos, gridSize), ...getDiagonalNeighbors(pos, gridSize)];
}

function getDirectionDeltas() {
    const deltas = [];
    for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
            if (dr === 0 && dc === 0) continue;
            deltas.push({ row: dr, col: dc });
        }
    }
    return deltas;
}

function isWithinGrid(pos, gridSize) {
    return pos.row >= 0 && pos.row < gridSize && pos.col >= 0 && pos.col < gridSize;
}

function findLineForExpose(gridSize, carrierPositions) {
    const deltas = getDirectionDeltas();
    for (let attempt = 0; attempt < 60; attempt += 1) {
        const carrierPos = carrierPositions[randomInt(0, carrierPositions.length - 1)];
        const delta = deltas[randomInt(0, deltas.length - 1)];
        const targetPos = { row: carrierPos.row - delta.row, col: carrierPos.col - delta.col };
        const attackerPos = { row: targetPos.row - delta.row, col: targetPos.col - delta.col };
        if (isWithinGrid(targetPos, gridSize) && isWithinGrid(attackerPos, gridSize)) {
            return { carrierPos, targetPos, attackerPos };
        }
    }
    return null;
}

function getTwoByTwoBlocks(carrierPos, gridSize) {
    const blocks = [];
    const offsets = [
        { row: -1, col: -1 },
        { row: -1, col: 0 },
        { row: 0, col: -1 },
        { row: 0, col: 0 }
    ];

    for (const offset of offsets) {
        const topLeft = { row: carrierPos.row + offset.row, col: carrierPos.col + offset.col };
        const block = [
            topLeft,
            { row: topLeft.row, col: topLeft.col + 1 },
            { row: topLeft.row + 1, col: topLeft.col },
            { row: topLeft.row + 1, col: topLeft.col + 1 }
        ];
        const withinGrid = block.every(p => p.row >= 0 && p.row < gridSize && p.col >= 0 && p.col < gridSize);
        if (withinGrid) {
            blocks.push(block);
        }
    }

    return blocks;
}

export function generateDefenderBoxLayout(carrierPos, pattern, gridSize) {
    if (pattern === 'adjacent-4') {
        return getOrthogonalNeighbors(carrierPos, gridSize);
    }

    if (pattern === 'adjacent-8') {
        return [
            ...getOrthogonalNeighbors(carrierPos, gridSize),
            ...getDiagonalNeighbors(carrierPos, gridSize)
        ];
    }

    if (pattern === 'box-2x2') {
        const blocks = getTwoByTwoBlocks(carrierPos, gridSize);
        if (blocks.length === 0) return [];
        const block = blocks[randomInt(0, blocks.length - 1)];
        return block.filter(pos => !(pos.row === carrierPos.row && pos.col === carrierPos.col));
    }

    return [];
}

export function enforceFrenzyPushRules(scenario) {
    const normalized = {
        ...scenario,
        attackerTeamPlayers: scenario.attackerTeamPlayers.map(player => ({
            ...player,
            team: 'attacker'
        })),
        defenderTeamPlayers: scenario.defenderTeamPlayers.map(player => ({
            ...player,
            team: 'defender'
        })),
        rules: {
            ...scenario.rules,
            frenzy: true,
            allowedOutcomes: FRENZY_ALLOWED_OUTCOMES
        }
    };

    if (!normalized.ballCarrier || normalized.ballCarrier.team !== 'defender') {
        normalized.ballCarrier = {
            team: 'defender',
            id: normalized.defender?.id
        };
    }

    return normalized;
}

function getExpectedDefenderCount(pattern) {
    if (pattern === 'adjacent-4') return 4;
    if (pattern === 'adjacent-8') return 8;
    if (pattern === 'box-2x2') return 3;
    return 0;
}

function getDefenderPatternForCount(defenderCount) {
    const supportCount = Math.max(defenderCount - 1, 0);
    if (supportCount >= 8) return 'adjacent-8';
    if (supportCount >= 4) return 'adjacent-4';
    return 'box-2x2';
}

function getValidCarrierPositions(pattern, gridSize) {
    const positions = [];
    for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
            const layout = generateDefenderBoxLayout({ row, col }, pattern, gridSize);
            if (layout.length === getExpectedDefenderCount(pattern)) {
                positions.push({ row, col });
            }
        }
    }
    return positions;
}

function hasUniquePositions(positions) {
    const seen = new Set();
    for (const pos of positions) {
        const key = `${pos.row}-${pos.col}`;
        if (seen.has(key)) return false;
        seen.add(key);
    }
    return true;
}

function getLegalPushDeltas(pushVector) {
    const deltas = [];
    for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
            if (dr === 0 && dc === 0) continue;
            const dot = dr * pushVector.row + dc * pushVector.col;
            if (dot >= 1) {
                deltas.push({ row: dr, col: dc });
            }
        }
    }
    return deltas;
}

function canPushOffboard(blockerPos, targetPos, gridSize) {
    const pushVector = {
        row: targetPos.row - blockerPos.row,
        col: targetPos.col - blockerPos.col
    };
    const deltas = getLegalPushDeltas(pushVector);
    return deltas.some(delta => {
        const pos = { row: targetPos.row + delta.row, col: targetPos.col + delta.col };
        return pos.row < 0 || pos.row >= gridSize || pos.col < 0 || pos.col >= gridSize;
    });
}

function hasExposeLine(attackerPos, targetPos, carrierPos) {
    const delta = { row: targetPos.row - attackerPos.row, col: targetPos.col - attackerPos.col };
    const normalized = { row: Math.sign(delta.row), col: Math.sign(delta.col) };
    if (normalized.row === 0 && normalized.col === 0) return false;
    const expectedTarget = { row: attackerPos.row + normalized.row, col: attackerPos.col + normalized.col };
    const expectedCarrier = { row: expectedTarget.row + normalized.row, col: expectedTarget.col + normalized.col };
    return (
        expectedTarget.row === targetPos.row &&
        expectedTarget.col === targetPos.col &&
        expectedCarrier.row === carrierPos.row &&
        expectedCarrier.col === carrierPos.col
    );
}

function hasSurfSequence(scenario) {
    const gridSize = scenario.board.gridSize;
    const attackers = [
        scenario.attacker,
        ...(scenario.attackerTeamPlayers || [])
    ].filter(Boolean);
    const defenders = [
        scenario.defender,
        ...(scenario.defenderTeamPlayers || [])
    ].filter(Boolean);

    return defenders.some(defender => {
        return attackers.some(attacker => {
            const adjacent = getAllNeighbors(defender.position, gridSize)
                .some(pos => pos.row === attacker.position.row && pos.col === attacker.position.col);
            if (!adjacent) return false;
            return canPushOffboard(attacker.position, defender.position, gridSize);
        });
    });
}

function hasExposeSequence(scenario) {
    const carrier = scenario.defender;
    const targetId = scenario.rules?.primaryTargetId;
    const target = targetId
        ? scenario.defenderTeamPlayers?.find(player => player.id === targetId)
        : scenario.defenderTeamPlayers?.[0];
    const attacker = scenario.attacker;

    if (!carrier || !target || !attacker) return false;
    return hasExposeLine(attacker.position, target.position, carrier.position);
}

function getAvailablePositions(usedPositions, gridSize) {
    const positions = [];
    for (let row = 0; row < gridSize; row += 1) {
        for (let col = 0; col < gridSize; col += 1) {
            const pos = { row, col };
            if (!positionInList(pos, usedPositions)) {
                positions.push(pos);
            }
        }
    }
    return positions;
}

function pickRandomPositions(available, count) {
    const selected = [];
    const pool = [...available];
    for (let i = 0; i < count && pool.length > 0; i += 1) {
        const index = randomInt(0, pool.length - 1);
        selected.push(pool.splice(index, 1)[0]);
    }
    return selected;
}

function getRandomSkillSet(allowedSkills, maxSkills = 2) {
    if (!Array.isArray(allowedSkills) || allowedSkills.length === 0) return [];
    const count = randomInt(0, Math.min(maxSkills, allowedSkills.length));
    const pool = [...allowedSkills];
    const skills = [];
    for (let i = 0; i < count; i += 1) {
        const index = randomInt(0, pool.length - 1);
        skills.push(pool.splice(index, 1)[0]);
    }
    return skills;
}

export function isFrenzyScenarioSolvable(scenario) {
    if (!scenario?.attacker?.position || !scenario?.defender?.position) return false;

    const allPositions = [
        scenario.attacker.position,
        scenario.defender.position,
        ...scenario.attackerTeamPlayers.map(player => player.position),
        ...scenario.defenderTeamPlayers.map(player => player.position)
    ];

    if (!hasUniquePositions(allPositions)) return false;

    const expectedDefenders = getExpectedDefenderCount(scenario.defenderBoxPattern);
    if (scenario.defenderTeamPlayers.length < expectedDefenders) return false;

    const requiredPositions = generateDefenderBoxLayout(
        scenario.defender.position,
        scenario.defenderBoxPattern,
        scenario.board.gridSize
    );
    const defenderPositions = scenario.defenderTeamPlayers.map(player => player.position);
    const hasRequiredLayout = requiredPositions.every(pos => positionInList(pos, defenderPositions));
    if (!hasRequiredLayout) return false;

    const practiceMode = scenario.rules?.practiceMode;
    if (practiceMode === 'expose') {
        const targetId = scenario.rules?.primaryTargetId;
        const target = targetId
            ? scenario.defenderTeamPlayers?.find(player => player.id === targetId)
            : scenario.defenderTeamPlayers?.[0];
        if (!target) return false;
        const attackerAdjacent = getAllAdjacentNeighbors(target.position, scenario.board.gridSize)
            .some(pos => pos.row === scenario.attacker.position.row && pos.col === scenario.attacker.position.col);
        if (!attackerAdjacent) return false;
    } else {
        const attackerAdjacent = getAllAdjacentNeighbors(scenario.defender.position, scenario.board.gridSize)
            .some(pos => pos.row === scenario.attacker.position.row && pos.col === scenario.attacker.position.col);
        if (!attackerAdjacent) return false;
    }

    const surfOk = hasSurfSequence(scenario);
    const exposeOk = hasExposeSequence(scenario);

    if (practiceMode === 'surf' && !surfOk && !scenario.rules?.allowNoChain) return false;
    if (practiceMode === 'expose' && !exposeOk && !scenario.rules?.allowNoChain) return false;

    return true;
}

export function generateFrenzyScenario({
    boardSize = 'half',
    defenderBoxPattern = 'adjacent-4',
    attackerCount = 1,
    defenderCount = 4,
    allowedSkills = [],
    practiceMode = 'surf',
    allowNoChain = false
} = {}) {
    const board = FRENZY_BOARD_SIZES[boardSize] || FRENZY_BOARD_SIZES.half;
    let resolvedPattern = defenderCount ? getDefenderPatternForCount(defenderCount) : defenderBoxPattern;
    if (practiceMode === 'surf' && resolvedPattern === 'adjacent-8') {
        resolvedPattern = 'adjacent-4';
    }
    const expectedDefenders = getExpectedDefenderCount(resolvedPattern);
    const carrierPositions = getValidCarrierPositions(resolvedPattern, board.gridSize);

    if (carrierPositions.length === 0) {
        throw new Error(`No valid carrier positions for pattern ${resolvedPattern}`);
    }

    for (let attempt = 0; attempt < 200; attempt += 1) {
        let carrierPos = carrierPositions[randomInt(0, carrierPositions.length - 1)];
        let attackerPos;
        let defenderPos;
        let primaryTargetPos = null;

        if (practiceMode === 'expose') {
            const line = findLineForExpose(board.gridSize, carrierPositions);
            if (!line) continue;
            carrierPos = line.carrierPos;
            attackerPos = line.attackerPos;
            primaryTargetPos = line.targetPos;
            defenderPos = carrierPos;
        } else {
            const attackerCandidates = getAllNeighbors(carrierPos, board.gridSize);
            if (attackerCandidates.length === 0) continue;
            attackerPos = attackerCandidates[randomInt(0, attackerCandidates.length - 1)];
            defenderPos = carrierPos;
        }

        const boxPositions = generateDefenderBoxLayout(carrierPos, resolvedPattern, board.gridSize)
            .filter(pos => !(pos.row === attackerPos.row && pos.col === attackerPos.col));

        if (boxPositions.length !== expectedDefenders) continue;

        if (practiceMode === 'surf' && resolvedPattern === 'adjacent-8') {
            const candidateTargets = [...boxPositions];
            let placed = false;
            while (candidateTargets.length > 0 && !placed) {
                const targetIndex = randomInt(0, candidateTargets.length - 1);
                const targetPos = candidateTargets.splice(targetIndex, 1)[0];
                const attackerCandidates = getAllNeighbors(targetPos, board.gridSize)
                    .filter(pos =>
                        !positionInList(pos, [carrierPos, ...boxPositions])
                    );
                if (attackerCandidates.length === 0) continue;
                attackerPos = attackerCandidates[randomInt(0, attackerCandidates.length - 1)];
                placed = true;
            }
            if (!placed) continue;
        }

        let primaryTargetId = null;
        if (practiceMode === 'expose' && primaryTargetPos) {
            const inBox = boxPositions.some(pos => positionInList(pos, [primaryTargetPos]));
            if (!inBox) {
                boxPositions[0] = primaryTargetPos;
            }
            primaryTargetId = 'def-0';
        }

        const attacker = {
            id: 'atk-main',
            position: attackerPos,
            baseST: randomInt(CONFIG.strengthRange.min, CONFIG.strengthRange.max),
            skills: getRandomSkillSet(allowedSkills)
        };
        const defender = {
            id: 'def-main',
            position: defenderPos,
            baseST: randomInt(CONFIG.strengthRange.min, CONFIG.strengthRange.max),
            skills: getRandomSkillSet(allowedSkills)
        };

        const defenderTeamPlayers = boxPositions.map((pos, index) => ({
            id: `def-${index}`,
            position: pos,
            team: 'defender',
            skills: getRandomSkillSet(allowedSkills)
        }));

        const usedPositions = [attackerPos, defenderPos, ...boxPositions];
        const attackerSupportCount = Math.max(attackerCount - 1, 0);
        const defenderSupportTarget = Math.max(defenderCount - 1, expectedDefenders);
        const defenderExtras = Math.max(defenderSupportTarget - expectedDefenders, 0);
        const availablePositions = getAvailablePositions(usedPositions, board.gridSize);
        const attackerSupportPositions = pickRandomPositions(availablePositions, attackerSupportCount);
        attackerSupportPositions.forEach(pos => usedPositions.push(pos));
        const remainingPositions = getAvailablePositions(usedPositions, board.gridSize);
        const defenderExtraPositions = pickRandomPositions(remainingPositions, defenderExtras);

        const attackerTeamPlayers = attackerSupportPositions.map((pos, index) => ({
            id: `atk-${index}`,
            position: pos,
            team: 'attacker',
            skills: getRandomSkillSet(allowedSkills)
        }));

        defenderExtraPositions.forEach((pos, index) => {
            defenderTeamPlayers.push({
                id: `def-extra-${index}`,
                position: pos,
                team: 'defender',
                skills: getRandomSkillSet(allowedSkills)
            });
        });

        const scenario = createFrenzyScenario({
            boardSize: board.size,
            defenderBoxPattern: resolvedPattern,
            attacker,
            defender,
            defenderTeamPlayers,
            attackerTeamPlayers,
            ballCarrier: { team: 'defender', id: defender.id },
            rules: {
                allowedSkills,
                allowedOutcomes: FRENZY_ALLOWED_OUTCOMES,
                practiceMode,
                primaryTargetId,
                allowNoChain
            }
        });

        if (isFrenzyScenarioSolvable(scenario)) {
            return scenario;
        }
    }

    throw new Error(`Unable to generate a valid Frenzy scenario for ${resolvedPattern}`);
}
