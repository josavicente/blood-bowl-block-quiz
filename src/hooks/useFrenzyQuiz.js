import { useCallback, useState } from 'react';
import { saveFrenzySession } from '../utils/storage';

const DEFAULT_ROUNDS = 10;

export function useFrenzyQuiz(totalRounds = DEFAULT_ROUNDS) {
    const [score, setScore] = useState(0);
    const [streak, setStreak] = useState(0);
    const [currentRound, setCurrentRound] = useState(1);
    const [isGameOver, setIsGameOver] = useState(false);

    const registerResult = useCallback((isCorrect) => {
        if (isGameOver) return;

        if (isCorrect) {
            setScore(prev => prev + 1);
            setStreak(prev => prev + 1);
        } else {
            setStreak(0);
        }

        setCurrentRound(prev => {
            const nextRound = prev + 1;
            if (nextRound > totalRounds) {
                const finalScore = isCorrect ? score + 1 : score;
                const finalStreak = isCorrect ? streak + 1 : 0;
                saveFrenzySession(finalScore, totalRounds, finalStreak);
                setIsGameOver(true);
                return prev;
            }
            return nextRound;
        });
    }, [isGameOver, score, streak, totalRounds]);

    const resetQuiz = useCallback(() => {
        setScore(0);
        setStreak(0);
        setCurrentRound(1);
        setIsGameOver(false);
    }, []);

    return {
        score,
        streak,
        currentRound,
        totalRounds,
        isGameOver,
        registerResult,
        resetQuiz
    };
}
