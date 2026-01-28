import { useState, useCallback, useEffect } from 'react';
import { generateScenario, getExplanation } from '../utils/scenarios';
import { saveSession } from '../utils/storage';
import { useLanguage } from './useLanguage';

const TOTAL_ROUNDS = 10;

function arraysEqual(a, b) {
    if (a.length !== b.length) return false;
    const sortedA = [...a].sort((x, y) => x.row - y.row || x.col - y.col);
    const sortedB = [...b].sort((x, y) => x.row - y.row || x.col - y.col);
    return sortedA.every((pos, i) => pos.row === sortedB[i].row && pos.col === sortedB[i].col);
}

export function useQuiz() {
    const { t } = useLanguage();
    const [playerCount, setPlayerCount] = useState(null); // null means random
    const [currentRound, setCurrentRound] = useState(1);
    const [score, setScore] = useState(0);
    const [scenario, setScenario] = useState(() => generateScenario(null));
    const [selectedDice, setSelectedDice] = useState(null);
    const [selectedChooser, setSelectedChooser] = useState(null);
    const [selectedAttackerAssists, setSelectedAttackerAssists] = useState([]);
    const [selectedDefenderAssists, setSelectedDefenderAssists] = useState([]);
    const [feedback, setFeedback] = useState(null);
    const [isGameOver, setIsGameOver] = useState(false);
    const [lastSession, setLastSession] = useState(null);

    // Restart quiz when player count changes
    useEffect(() => {
        restart();
    }, [playerCount]);

    const toggleAttackerAssist = useCallback((pos) => {
        setSelectedAttackerAssists(prev => {
            const exists = prev.some(p => p.row === pos.row && p.col === pos.col);
            if (exists) {
                return prev.filter(p => !(p.row === pos.row && p.col === pos.col));
            }
            return [...prev, pos];
        });
    }, []);

    const toggleDefenderAssist = useCallback((pos) => {
        setSelectedDefenderAssists(prev => {
            const exists = prev.some(p => p.row === pos.row && p.col === pos.col);
            if (exists) {
                return prev.filter(p => !(p.row === pos.row && p.col === pos.col));
            }
            return [...prev, pos];
        });
    }, []);

    const checkAnswer = useCallback(() => {
        const diceCorrect = selectedDice === scenario.correctDice;
        const chooserCorrect = selectedChooser === scenario.correctChooser;
        const attackerAssistsCorrect = arraysEqual(selectedAttackerAssists, scenario.attackerAssists);
        const defenderAssistsCorrect = arraysEqual(selectedDefenderAssists, scenario.defenderAssists);

        const isCorrect = diceCorrect && chooserCorrect && attackerAssistsCorrect && defenderAssistsCorrect;

        const newScore = isCorrect ? score + 1 : score;
        if (isCorrect) {
            setScore(newScore);
        }

        const explanation = getExplanation(scenario, t);

        let wrongParts = [];
        if (!attackerAssistsCorrect) {
            wrongParts.push(t('inc_atk_assists', { s: selectedAttackerAssists.length, c: scenario.attackerAssists.length }));
        }
        if (!defenderAssistsCorrect) {
            wrongParts.push(t('inc_def_assists', { s: selectedDefenderAssists.length, c: scenario.defenderAssists.length }));
        }
        if (!diceCorrect) {
            wrongParts.push(t('inc_dice', { s: selectedDice, c: scenario.correctDice }));
        }
        if (!chooserCorrect) {
            wrongParts.push(t('inc_chooser', { s: selectedChooser, c: scenario.correctChooser }));
        }

        const wrongNote = !isCorrect
            ? t('inc_prefix') + wrongParts.join(', ')
            : '';

        setFeedback({
            isCorrect,
            explanation: explanation + wrongNote
        });
    }, [selectedDice, selectedChooser, selectedAttackerAssists, selectedDefenderAssists, scenario, score, t]);

    const nextRound = useCallback(() => {
        if (currentRound >= TOTAL_ROUNDS) {
            const finalScore = feedback?.isCorrect ? score : score;
            const session = saveSession(finalScore, TOTAL_ROUNDS);
            setLastSession(session);
            setIsGameOver(true);
        } else {
            setCurrentRound(prev => prev + 1);
            setScenario(generateScenario(playerCount));
            setSelectedDice(null);
            setSelectedChooser(null);
            setSelectedAttackerAssists([]);
            setSelectedDefenderAssists([]);
            setFeedback(null);
        }
    }, [currentRound, score, feedback, playerCount]);

    const restart = useCallback(() => {
        setCurrentRound(1);
        setScore(0);
        setScenario(generateScenario(playerCount));
        setSelectedDice(null);
        setSelectedChooser(null);
        setSelectedAttackerAssists([]);
        setSelectedDefenderAssists([]);
        setFeedback(null);
        setIsGameOver(false);
        setLastSession(null);
    }, [playerCount]);

    const canSubmit = selectedDice !== null && selectedChooser !== null;

    return {
        playerCount,
        setPlayerCount,
        currentRound,
        totalRounds: TOTAL_ROUNDS,
        score,
        scenario,
        selectedDice,
        setSelectedDice,
        selectedChooser,
        setSelectedChooser,
        selectedAttackerAssists,
        selectedDefenderAssists,
        toggleAttackerAssist,
        toggleDefenderAssist,
        feedback,
        isGameOver,
        lastSession,
        canSubmit,
        checkAnswer,
        nextRound,
        restart
    };
}
