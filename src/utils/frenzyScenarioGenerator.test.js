import { describe, expect, test } from 'vitest';
import { generateDefenderBoxLayout, generateFrenzyScenario, isFrenzyScenarioSolvable } from './scenarios.js';

describe('Frenzy scenario generator', () => {
    test('adjacent-4 layout returns orthogonal neighbors', () => {
        const carrier = { row: 2, col: 2 };
        const layout = generateDefenderBoxLayout(carrier, 'adjacent-4', 5);
        const positions = layout.map(pos => `${pos.row}-${pos.col}`);

        expect(layout).toHaveLength(4);
        expect(positions).toEqual(expect.arrayContaining(['1-2', '3-2', '2-1', '2-3']));
    });

    test('adjacent-8 layout returns all surrounding squares', () => {
        const carrier = { row: 2, col: 2 };
        const layout = generateDefenderBoxLayout(carrier, 'adjacent-8', 5);
        const positions = layout.map(pos => `${pos.row}-${pos.col}`);

        expect(layout).toHaveLength(8);
        expect(positions).toEqual(expect.arrayContaining(['1-1', '1-2', '1-3', '2-1', '2-3', '3-1', '3-2', '3-3']));
    });

    test('box-2x2 layout returns 3 squares around the carrier', () => {
        const carrier = { row: 2, col: 2 };
        const layout = generateDefenderBoxLayout(carrier, 'box-2x2', 5);

        expect(layout).toHaveLength(3);
        expect(layout.every(pos => pos.row >= 0 && pos.row < 5 && pos.col >= 0 && pos.col < 5)).toBe(true);
        expect(layout.some(pos => pos.row === carrier.row && pos.col === carrier.col)).toBe(false);
    });

    test('generateFrenzyScenario produces a solvable scenario', () => {
        const scenario = generateFrenzyScenario({ boardSize: 'half', defenderBoxPattern: 'adjacent-4' });
        expect(isFrenzyScenarioSolvable(scenario)).toBe(true);
    });
});
