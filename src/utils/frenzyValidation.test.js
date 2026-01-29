import { describe, expect, test } from 'vitest';
import { createFrenzyScenario, isFrenzyScenarioSolvable } from './scenarios.js';

const baseAttacker = {
    id: 'atk-main',
    position: { row: 1, col: 1 },
    baseST: 3,
    skills: []
};

const baseDefender = {
    id: 'def-main',
    position: { row: 2, col: 2 },
    baseST: 3,
    skills: []
};

function buildScenario({ attacker = baseAttacker, defender = baseDefender, defenderTeamPlayers }) {
    return createFrenzyScenario({
        boardSize: 'half',
        defenderBoxPattern: 'adjacent-4',
        attacker,
        defender,
        defenderTeamPlayers,
        attackerTeamPlayers: [],
        ballCarrier: { team: 'defender', id: defender.id }
    });
}

describe('Frenzy scenario solvability', () => {
    test('returns true for a valid adjacent-4 configuration', () => {
        const defenders = [
            { id: 'd1', position: { row: 1, col: 2 }, skills: [] },
            { id: 'd2', position: { row: 2, col: 1 }, skills: [] },
            { id: 'd3', position: { row: 2, col: 3 }, skills: [] },
            { id: 'd4', position: { row: 3, col: 2 }, skills: [] }
        ];
        const scenario = buildScenario({ defenderTeamPlayers: defenders });

        expect(isFrenzyScenarioSolvable(scenario)).toBe(true);
    });

    test('returns false when positions overlap', () => {
        const defenders = [
            { id: 'd1', position: { row: 1, col: 1 }, skills: [] },
            { id: 'd2', position: { row: 2, col: 1 }, skills: [] },
            { id: 'd3', position: { row: 2, col: 3 }, skills: [] },
            { id: 'd4', position: { row: 3, col: 2 }, skills: [] }
        ];
        const scenario = buildScenario({ defenderTeamPlayers: defenders });

        expect(isFrenzyScenarioSolvable(scenario)).toBe(false);
    });

    test('returns false when defender count is incorrect', () => {
        const defenders = [
            { id: 'd1', position: { row: 1, col: 2 }, skills: [] },
            { id: 'd2', position: { row: 2, col: 1 }, skills: [] },
            { id: 'd3', position: { row: 2, col: 3 }, skills: [] }
        ];
        const scenario = buildScenario({ defenderTeamPlayers: defenders });

        expect(isFrenzyScenarioSolvable(scenario)).toBe(false);
    });

    test('returns false when attacker is not adjacent', () => {
        const defenders = [
            { id: 'd1', position: { row: 1, col: 2 }, skills: [] },
            { id: 'd2', position: { row: 2, col: 1 }, skills: [] },
            { id: 'd3', position: { row: 2, col: 3 }, skills: [] },
            { id: 'd4', position: { row: 3, col: 2 }, skills: [] }
        ];
        const scenario = buildScenario({
            defenderTeamPlayers: defenders,
            attacker: { ...baseAttacker, position: { row: 0, col: 0 } }
        });

        expect(isFrenzyScenarioSolvable(scenario)).toBe(false);
    });
});
