function positionsEqual(a, b) {
    return a?.row === b?.row && a?.col === b?.col;
}

function getAllAdjacent(pos, gridSize) {
    const adjacent = [];
    for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
            if (dr === 0 && dc === 0) continue;
            const row = pos.row + dr;
            const col = pos.col + dc;
            if (row >= 0 && row < gridSize && col >= 0 && col < gridSize) {
                adjacent.push({ row, col });
            }
        }
    }
    return adjacent;
}

function getPushVector(blockerPos, targetPos) {
    return {
        row: targetPos.row - blockerPos.row,
        col: targetPos.col - blockerPos.col
    };
}

function getPushSquares(targetPos, pushVector, gridSize) {
    const adjacent = getAllAdjacent(targetPos, gridSize);
    return adjacent.filter(pos => {
        const v = { row: pos.row - targetPos.row, col: pos.col - targetPos.col };
        const dot = v.row * pushVector.row + v.col * pushVector.col;
        return dot >= 1;
    });
}

function getPlayerById(scenario, playerId) {
    if (!playerId) return null;
    const players = [
        scenario.attacker,
        scenario.defender,
        ...(scenario.attackerTeamPlayers || []),
        ...(scenario.defenderTeamPlayers || [])
    ];
    return players.find(player => player.id === playerId) || null;
}

function isAdjacent(attackerPos, targetPos, gridSize) {
    return getAllAdjacent(attackerPos, gridSize).some(pos => positionsEqual(pos, targetPos));
}

function hasEmptySquareAlongVector(destination, vector, occupiedSet, gridSize) {
    let current = { ...destination };
    while (occupiedSet.has(`${current.row}-${current.col}`)) {
        const next = { row: current.row + vector.row, col: current.col + vector.col };
        if (next.row < 0 || next.row >= gridSize || next.col < 0 || next.col >= gridSize) {
            return false;
        }
        current = next;
    }
    return true;
}

function buildPlayersById(scenario) {
    const players = [
        scenario.attacker,
        scenario.defender,
        ...(scenario.attackerTeamPlayers || []),
        ...(scenario.defenderTeamPlayers || [])
    ].filter(Boolean);
    const map = new Map();
    players.forEach(player => {
        map.set(player.id, {
            id: player.id,
            team: player.team,
            position: { ...player.position }
        });
    });
    return map;
}

function applyPush(playersById, blockerId, targetId, destination, gridSize, removed) {
    if (!destination) return;
    const blocker = playersById.get(blockerId);
    const target = playersById.get(targetId);
    if (!blocker || !target) return;

    const originalTargetPos = { ...target.position };
    const positionToId = new Map();
    playersById.forEach(player => {
        positionToId.set(`${player.position.row}-${player.position.col}`, player.id);
    });

    if (destination.offboard) {
        removed.add(targetId);
        positionToId.delete(`${target.position.row}-${target.position.col}`);
    } else {
        const vector = {
            row: destination.row - target.position.row,
            col: destination.col - target.position.col
        };

        const pushAlong = (pos) => {
            const next = { row: pos.row + vector.row, col: pos.col + vector.col };
            const key = `${pos.row}-${pos.col}`;
            const id = positionToId.get(key);
            if (!id) return;

            if (next.row < 0 || next.row >= gridSize || next.col < 0 || next.col >= gridSize) {
                removed.add(id);
                positionToId.delete(key);
                playersById.delete(id);
                return;
            }

            const nextKey = `${next.row}-${next.col}`;
            if (positionToId.has(nextKey)) {
                pushAlong(next);
            }
            positionToId.delete(key);
            positionToId.set(nextKey, id);
            const player = playersById.get(id);
            if (player) {
                player.position = next;
            }
        };

        if (positionToId.has(`${destination.row}-${destination.col}`)) {
            pushAlong({ row: destination.row, col: destination.col });
        }

        positionToId.delete(`${target.position.row}-${target.position.col}`);
        positionToId.set(`${destination.row}-${destination.col}`, targetId);
        target.position = { row: destination.row, col: destination.col };
    }

    const blockerFromKey = `${blocker.position.row}-${blocker.position.col}`;
    positionToId.delete(blockerFromKey);
    blocker.position = { ...originalTargetPos };
    positionToId.set(`${originalTargetPos.row}-${originalTargetPos.col}`, blockerId);
}

function validatePush(blockerPos, targetPos, destination, occupiedSet, gridSize) {
    if (!destination) return { ok: false, reason: 'invalid_push' };

    const pushVector = getPushVector(blockerPos, targetPos);
    const legalSquares = getPushSquares(targetPos, pushVector, gridSize);

    if (destination.offboard) {
        let legalOffboard = false;
        for (let dr = -1; dr <= 1; dr += 1) {
            for (let dc = -1; dc <= 1; dc += 1) {
                if (dr === 0 && dc === 0) continue;
                const dot = dr * pushVector.row + dc * pushVector.col;
                if (dot < 1) continue;
                const next = { row: targetPos.row + dr, col: targetPos.col + dc };
                if (next.row < 0 || next.row >= gridSize || next.col < 0 || next.col >= gridSize) {
                    legalOffboard = true;
                }
            }
        }
        if (!legalOffboard) return { ok: false, reason: 'invalid_push' };
        return { ok: true };
    }

    if (destination.row < 0 || destination.row >= gridSize) return { ok: false, reason: 'invalid_push' };
    if (destination.col < 0 || destination.col >= gridSize) return { ok: false, reason: 'invalid_push' };

    const isLegalDestination = legalSquares.some(pos => positionsEqual(pos, destination));
    if (!isLegalDestination) return { ok: false, reason: 'invalid_push' };

    if (occupiedSet.has(`${destination.row}-${destination.col}`)) {
        const hasSpace = hasEmptySquareAlongVector(destination, {
            row: destination.row - targetPos.row,
            col: destination.col - targetPos.col
        }, occupiedSet, gridSize);
        if (!hasSpace) return { ok: false, reason: 'invalid_chain' };
    }

    return { ok: true };
}

export function validateFrenzySequence(scenario, attempt) {
    if (!scenario?.board || !attempt) {
        return { isValid: false, reason: 'missing_scenario_or_attempt' };
    }

    const gridSize = scenario.board.gridSize;
    const blocker = getPlayerById(scenario, attempt.blockerId);
    const target = getPlayerById(scenario, attempt.targetId);
    const players = [
        scenario.attacker,
        scenario.defender,
        ...(scenario.attackerTeamPlayers || []),
        ...(scenario.defenderTeamPlayers || [])
    ].filter(Boolean);
    const occupiedSet = new Set(players.map(player => `${player.position.row}-${player.position.col}`));

    if (!blocker || blocker.team !== 'attacker') {
        return { isValid: false, reason: 'invalid_blocker' };
    }
    if (!target || target.team !== 'defender') {
        return { isValid: false, reason: 'invalid_target' };
    }
    if (!isAdjacent(blocker.position, target.position, gridSize)) {
        return { isValid: false, reason: 'not_adjacent' };
    }

    const firstPush = validatePush(blocker.position, target.position, attempt.pushDestination, occupiedSet, gridSize);
    if (!firstPush.ok) {
        return { isValid: false, reason: firstPush.reason };
    }

    const newBlockerPos = { ...target.position };
    const newTargetPos = { ...attempt.pushDestination };
    const requiresSecondPush = isAdjacent(newBlockerPos, newTargetPos, gridSize);

    if (requiresSecondPush && !attempt.secondPushDestination) {
        return { isValid: false, reason: 'invalid_chain' };
    }

    if (!requiresSecondPush && attempt.secondPushDestination) {
        return { isValid: false, reason: 'invalid_chain' };
    }

    if (requiresSecondPush) {
        const secondPush = validatePush(newBlockerPos, newTargetPos, attempt.secondPushDestination, occupiedSet, gridSize);
        if (!secondPush.ok) {
            return { isValid: false, reason: secondPush.reason };
        }
    }

    const playersById = buildPlayersById(scenario);
    const removed = new Set();
    const ballCarrierId = scenario.ballCarrier?.id || scenario.defender?.id;
    const originalCarrierPos = ballCarrierId ? { ...playersById.get(ballCarrierId)?.position } : null;

    applyPush(playersById, blocker.id, target.id, attempt.pushDestination, gridSize, removed);
    if (requiresSecondPush && attempt.secondPushDestination && playersById.has(target.id)) {
        applyPush(playersById, blocker.id, target.id, attempt.secondPushDestination, gridSize, removed);
    }

    const practiceMode = scenario.rules?.practiceMode;
    if (practiceMode === 'surf') {
        const removedDefender = [...removed].some(id => {
            const original = players.find(player => player.id === id);
            return original?.team === 'defender';
        });
        if (!removedDefender) {
            return { isValid: false, reason: 'objective_failed' };
        }
    }

    if (practiceMode === 'expose') {
        if (!ballCarrierId || !originalCarrierPos) {
            return { isValid: false, reason: 'objective_failed' };
        }
        const carrier = playersById.get(ballCarrierId);
        if (!carrier) {
            return { isValid: false, reason: 'objective_failed' };
        }
        const moved = carrier.position.row !== originalCarrierPos.row || carrier.position.col !== originalCarrierPos.col;
        if (!moved) {
            const occupiedAfter = new Set();
            playersById.forEach(player => {
                occupiedAfter.add(`${player.position.row}-${player.position.col}`);
            });
            const adjacent = getAllAdjacent(carrier.position, gridSize);
            const hasEmptyAdjacent = adjacent.some(pos => !occupiedAfter.has(`${pos.row}-${pos.col}`));
            const blockerAdjacent = isAdjacent(blocker.position, carrier.position, gridSize);
            if (!hasEmptyAdjacent && !blockerAdjacent) {
                return { isValid: false, reason: 'objective_failed' };
            }
        }
    }

    return { isValid: true };
}
