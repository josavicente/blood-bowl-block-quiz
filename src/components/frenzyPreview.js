function positionsEqual(a, b) {
    return a?.row === b?.row && a?.col === b?.col;
}

function isWithinGrid(pos, gridSize) {
    return pos.row >= 0 && pos.row < gridSize && pos.col >= 0 && pos.col < gridSize;
}

function applyPush(playersById, blockerId, targetId, destination, gridSize) {
    if (!blockerId || !targetId || !destination) return { playersById, removed: new Set() };
    const blocker = playersById.get(blockerId);
    const target = playersById.get(targetId);
    if (!blocker || !target) return { playersById, removed: new Set() };

    const removed = new Set();
    const originalTargetPos = { ...target.position };
    const vector = destination.offboard
        ? null
        : {
            row: destination.row - target.position.row,
            col: destination.col - target.position.col
        };

    const positionToId = new Map();
    playersById.forEach(player => {
        positionToId.set(`${player.position.row}-${player.position.col}`, player.id);
    });

    const freeDestination = () => {
        if (!vector) return;
        const key = `${destination.row}-${destination.col}`;
        const occupantId = positionToId.get(key);
        if (!occupantId) return;

        const pushAlong = (pos) => {
            const next = { row: pos.row + vector.row, col: pos.col + vector.col };
            if (!isWithinGrid(next, gridSize)) {
                const id = positionToId.get(`${pos.row}-${pos.col}`);
                if (id) {
                    removed.add(id);
                    positionToId.delete(`${pos.row}-${pos.col}`);
                }
                return;
            }
            const nextKey = `${next.row}-${next.col}`;
            if (positionToId.has(nextKey)) {
                pushAlong(next);
            }
            const id = positionToId.get(`${pos.row}-${pos.col}`);
            if (id) {
                positionToId.delete(`${pos.row}-${pos.col}`);
                positionToId.set(nextKey, id);
                const player = playersById.get(id);
                if (player) {
                    player.position = next;
                }
            }
        };

        pushAlong({ row: destination.row, col: destination.col });
    };

    if (destination.offboard) {
        removed.add(targetId);
        positionToId.delete(`${target.position.row}-${target.position.col}`);
    } else {
        freeDestination();
        positionToId.delete(`${target.position.row}-${target.position.col}`);
        positionToId.set(`${destination.row}-${destination.col}`, targetId);
        target.position = { row: destination.row, col: destination.col };
    }

    const blockerFromKey = `${blocker.position.row}-${blocker.position.col}`;
    positionToId.delete(blockerFromKey);
    const newBlockerPos = { row: originalTargetPos.row, col: originalTargetPos.col };
    blocker.position = { ...newBlockerPos };
    positionToId.set(`${newBlockerPos.row}-${newBlockerPos.col}`, blockerId);

    return { playersById, removed };
}

export function computePreviewScenario(scenario, selection) {
    if (!scenario) return null;
    const gridSize = scenario.board.gridSize;
    const allPlayers = [
        scenario.attacker,
        scenario.defender,
        ...(scenario.attackerTeamPlayers || []),
        ...(scenario.defenderTeamPlayers || [])
    ].filter(Boolean);

    const playersById = new Map();
    allPlayers.forEach(player => {
        playersById.set(player.id, {
            ...player,
            position: { ...player.position }
        });
    });

    let removed = new Set();
    if (selection?.selectedPushDestination) {
        const result = applyPush(playersById, selection.selectedBlockerId, selection.selectedTargetId, selection.selectedPushDestination, gridSize);
        removed = new Set([...removed, ...result.removed]);
    }

    if (selection?.secondPushDestination) {
        const currentBlockerId = selection.selectedBlockerId;
        const currentTargetId = selection.selectedTargetId;
        const result = applyPush(playersById, currentBlockerId, currentTargetId, selection.secondPushDestination, gridSize);
        removed = new Set([...removed, ...result.removed]);
    }

    return {
        playersById,
        removed
    };
}
