import { useCallback, useMemo, useState } from 'react';

function positionsEqual(a, b) {
    return a?.row === b?.row && a?.col === b?.col;
}

function getAdjacentPositions(pos, gridSize) {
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
    const candidates = getAdjacentPositions(targetPos, gridSize);
    return candidates.filter(pos => {
        const v = { row: pos.row - targetPos.row, col: pos.col - targetPos.col };
        const dot = v.row * pushVector.row + v.col * pushVector.col;
        return dot >= 1;
    });
}

function getLegalDeltas(pushVector) {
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

function positionInList(pos, list) {
    return list.some(item => positionsEqual(item, pos));
}

function filterSkills(skills, allowedSkills) {
    if (!Array.isArray(skills)) return [];
    if (!Array.isArray(allowedSkills) || allowedSkills.length === 0) return skills;
    return skills.filter(skill => allowedSkills.includes(skill));
}

function buildPlayers(scenario) {
    const allowedSkills = scenario?.rules?.allowedSkills;
    const players = [];
    if (scenario?.attacker) {
        players.push({
            ...scenario.attacker,
            team: 'attacker',
            role: 'main',
            skills: filterSkills(scenario.attacker.skills, allowedSkills)
        });
    }
    if (scenario?.defender) {
        players.push({
            ...scenario.defender,
            team: 'defender',
            role: 'main',
            skills: filterSkills(scenario.defender.skills, allowedSkills)
        });
    }
    scenario?.attackerTeamPlayers?.forEach(player => {
        players.push({
            ...player,
            team: 'attacker',
            role: 'support',
            skills: filterSkills(player.skills, allowedSkills)
        });
    });
    scenario?.defenderTeamPlayers?.forEach(player => {
        players.push({
            ...player,
            team: 'defender',
            role: 'support',
            skills: filterSkills(player.skills, allowedSkills)
        });
    });
    return players;
}

export function useFrenzySelection(scenario) {
    const [step, setStep] = useState('blocker');
    const [selectedBlockerId, setSelectedBlockerId] = useState(null);
    const [selectedTargetId, setSelectedTargetId] = useState(null);
    const [selectedPushDestination, setSelectedPushDestination] = useState(null);
    const [secondPushDestination, setSecondPushDestination] = useState(null);

    const players = useMemo(() => buildPlayers(scenario), [scenario]);
    const playersById = useMemo(() => {
        const map = new Map();
        players.forEach(player => map.set(player.id, player));
        return map;
    }, [players]);

    const selectedBlocker = selectedBlockerId ? playersById.get(selectedBlockerId) : null;
    const selectedTarget = selectedTargetId ? playersById.get(selectedTargetId) : null;
    const pushVector = selectedBlocker && selectedTarget
        ? getPushVector(selectedBlocker.position, selectedTarget.position)
        : null;

    const occupiedPositions = useMemo(
        () => players.map(player => player.position),
        [players]
    );

    const simulatePush = useCallback((blockerPos, targetPos, destination) => {
        if (!destination || !scenario?.board) return null;
        const gridSize = scenario.board.gridSize;
        const vector = {
            row: destination.row - targetPos.row,
            col: destination.col - targetPos.col
        };

        const occupied = occupiedPositions.map(pos => ({ ...pos }));
        const removeIndex = occupied.findIndex(pos => positionsEqual(pos, targetPos));
        if (removeIndex === -1) return null;
        occupied.splice(removeIndex, 1);

        let currentDest = { ...destination };
        while (true) {
            if (currentDest.row < 0 || currentDest.row >= gridSize || currentDest.col < 0 || currentDest.col >= gridSize) {
                return null;
            }
            const hitIndex = occupied.findIndex(pos => positionsEqual(pos, currentDest));
            if (hitIndex === -1) {
                occupied.push({ ...currentDest });
                break;
            }
            const pushed = occupied[hitIndex];
            const nextPos = { row: pushed.row + vector.row, col: pushed.col + vector.col };
            occupied[hitIndex] = { ...currentDest };
            currentDest = nextPos;
        }

        const newBlockerPos = { ...targetPos };
        const newTargetPos = { ...destination };
        const blockerIndex = occupied.findIndex(pos => positionsEqual(pos, newBlockerPos));
        if (blockerIndex === -1) {
            occupied.push(newBlockerPos);
        }

        return {
            blockerPos: newBlockerPos,
            targetPos: newTargetPos,
            occupied
        };
    }, [occupiedPositions, scenario]);

    const validTargets = useMemo(() => {
        if (!selectedBlocker || !scenario?.board) return [];
        const adjacent = getAdjacentPositions(selectedBlocker.position, scenario.board.gridSize);
        return players
            .filter(player => player.team === 'defender' && positionInList(player.position, adjacent))
            .map(player => player.position);
    }, [players, scenario, selectedBlocker]);

    const validPushSquares = useMemo(() => {
        if (!scenario?.rules?.allowedOutcomes?.includes('push')) return [];
        if (!scenario?.board || !pushVector) return [];
        if (!selectedTarget) return [];

        if (step === 'push2' && selectedPushDestination) {
            const simulation = simulatePush(selectedBlocker.position, selectedTarget.position, selectedPushDestination);
            if (!simulation) return [];
            const secondVector = {
                row: simulation.targetPos.row - simulation.blockerPos.row,
                col: simulation.targetPos.col - simulation.blockerPos.col
            };
            const candidates = getPushSquares(simulation.targetPos, secondVector, scenario.board.gridSize);
            const emptySquares = candidates.filter(pos => !positionInList(pos, occupiedPositions));
            return emptySquares.length > 0 ? emptySquares : candidates;
        }

        const candidates = getPushSquares(selectedTarget.position, pushVector, scenario.board.gridSize);
        const emptySquares = candidates.filter(pos => !positionInList(pos, occupiedPositions));
        return emptySquares.length > 0 ? emptySquares : candidates;
    }, [occupiedPositions, pushVector, scenario, selectedBlocker, selectedPushDestination, selectedTarget, simulatePush, step]);

    const validOffboardPositions = useMemo(() => {
        if (!scenario?.rules?.allowedOutcomes?.includes('push')) return [];
        if (!scenario?.board || !pushVector || !selectedTarget) return [];

        const gridSize = scenario.board.gridSize;
        if (step === 'push2' && selectedPushDestination) {
            const simulation = simulatePush(selectedBlocker.position, selectedTarget.position, selectedPushDestination);
            if (!simulation) return false;
            const secondVector = {
                row: simulation.targetPos.row - simulation.blockerPos.row,
                col: simulation.targetPos.col - simulation.blockerPos.col
            };
            const positions = [];
            getLegalDeltas(secondVector).forEach(delta => {
                const pos = { row: simulation.targetPos.row + delta.row, col: simulation.targetPos.col + delta.col };
                if (pos.col < 0 || pos.col >= gridSize) {
                    positions.push({
                        row: pos.row,
                        col: pos.col < 0 ? -1 : gridSize,
                        offboard: true
                    });
                }
            });
            return positions;
        }

        const positions = [];
        getLegalDeltas(pushVector).forEach(delta => {
            const pos = { row: selectedTarget.position.row + delta.row, col: selectedTarget.position.col + delta.col };
            if (pos.col < 0 || pos.col >= gridSize) {
                positions.push({
                    row: pos.row,
                    col: pos.col < 0 ? -1 : gridSize,
                    offboard: true
                });
            }
        });
        return positions;
    }, [pushVector, scenario, selectedBlocker, selectedPushDestination, selectedTarget, simulatePush, step]);

    const requiresSecondPush = useMemo(() => {
        if (!selectedBlocker || !selectedTarget || !selectedPushDestination || !scenario?.board) return false;
        if (selectedPushDestination?.offboard) return false;
        const simulation = simulatePush(selectedBlocker.position, selectedTarget.position, selectedPushDestination);
        if (!simulation) return false;
        return getAdjacentPositions(simulation.blockerPos, scenario.board.gridSize)
            .some(pos => positionsEqual(pos, simulation.targetPos));
    }, [selectedBlocker, selectedPushDestination, selectedTarget, scenario, simulatePush]);

    const resetSelection = useCallback(() => {
        setStep('blocker');
        setSelectedBlockerId(null);
        setSelectedTargetId(null);
        setSelectedPushDestination(null);
        setSecondPushDestination(null);
    }, []);

    const selectBlocker = useCallback((playerId) => {
        setSelectedBlockerId(playerId);
        setSelectedTargetId(null);
        setSelectedPushDestination(null);
        setSecondPushDestination(null);
        setStep('target');
    }, []);

    const selectTarget = useCallback((playerId) => {
        setSelectedTargetId(playerId);
        setSelectedPushDestination(null);
        setSecondPushDestination(null);
        setStep('push1');
    }, []);

    const selectPushDestination = useCallback((position) => {
        setSelectedPushDestination(position);
        if (position?.offboard) {
            setStep('done');
            return;
        }
        const simulation = selectedBlocker && selectedTarget
            ? simulatePush(selectedBlocker.position, selectedTarget.position, position)
            : null;
        if (simulation && scenario?.board) {
            const needsSecond = getAdjacentPositions(simulation.blockerPos, scenario.board.gridSize)
                .some(pos => positionsEqual(pos, simulation.targetPos));
            setStep(needsSecond ? 'push2' : 'done');
        } else {
            setStep('push2');
        }
    }, [scenario, selectedBlocker, selectedTarget, simulatePush]);

    const selectSecondPushDestination = useCallback((position) => {
        setSecondPushDestination(position);
        setStep('done');
    }, []);


    const handleSelectCell = useCallback(
        ({ player, position }) => {
            if ((step === 'push1' || step === 'push2') && position) {
                if (positionInList(position, validPushSquares)) {
                    if (step === 'push1') {
                        selectPushDestination(position);
                    } else {
                        selectSecondPushDestination(position);
                    }
                    return;
                }
                if (position.offboard) {
                    if (step === 'push1') {
                        selectPushDestination(position);
                    } else {
                        selectSecondPushDestination(position);
                    }
                    return;
                }
            }

            if (player?.team === 'attacker') {
                selectBlocker(player.id);
                return;
            }

            if (step === 'target' && player?.team === 'defender') {
                if (positionInList(player.position, validTargets)) {
                    selectTarget(player.id);
                }
                return;
            }

            if (step === 'push2' && !requiresSecondPush) {
                setStep('done');
            }
        },
        [
            selectBlocker,
            selectTarget,
            selectPushDestination,
            selectSecondPushDestination,
            step,
            validTargets,
            validPushSquares,
            requiresSecondPush
        ]
    );

    return {
        step,
        selectedBlockerId,
        selectedTargetId,
        selectedPushDestination,
        secondPushDestination,
        selectedBlocker,
        selectedTarget,
        validTargets,
        validPushSquares,
        pushVector,
        requiresSecondPush,
        validOffboardPositions,
        resetSelection,
        handleSelectCell
    };
}
