/**
 * localStorage utilities for score persistence
 */

const STORAGE_KEY = 'bloodbowl_quiz_history';
const FRENZY_STORAGE_KEY = 'bloodbowl_frenzy_history';

export function getHistory() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
}

export function getFrenzyHistory() {
    try {
        const data = localStorage.getItem(FRENZY_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
}

export function saveSession(score, total) {
    const history = getHistory();
    const session = {
        id: Date.now(),
        date: new Date().toISOString(),
        score,
        total,
        percentage: Math.round((score / total) * 100)
    };
    history.unshift(session);
    // Keep last 50 sessions
    const trimmed = history.slice(0, 50);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    return session;
}

export function saveFrenzySession(score, total, streak) {
    const history = getFrenzyHistory();
    const session = {
        id: Date.now(),
        date: new Date().toISOString(),
        score,
        total,
        streak,
        percentage: Math.round((score / total) * 100)
    };
    history.unshift(session);
    const trimmed = history.slice(0, 50);
    localStorage.setItem(FRENZY_STORAGE_KEY, JSON.stringify(trimmed));
    return session;
}

export function clearHistory() {
    localStorage.removeItem(STORAGE_KEY);
}

export function clearFrenzyHistory() {
    localStorage.removeItem(FRENZY_STORAGE_KEY);
}

export function getStats() {
    const history = getHistory();
    if (history.length === 0) {
        return { bestScore: 0, bestPercentage: 0, averagePercentage: 0, totalGames: 0 };
    }

    const bestSession = history.reduce((best, session) =>
        session.percentage > best.percentage ? session : best
        , history[0]);

    const averagePercentage = Math.round(
        history.reduce((sum, s) => sum + s.percentage, 0) / history.length
    );

    return {
        bestScore: bestSession.score,
        bestTotal: bestSession.total,
        bestPercentage: bestSession.percentage,
        averagePercentage,
        totalGames: history.length
    };
}

export function getFrenzyStats() {
    const history = getFrenzyHistory();
    if (history.length === 0) {
        return { bestScore: 0, bestPercentage: 0, averagePercentage: 0, totalGames: 0, bestStreak: 0 };
    }

    const bestSession = history.reduce((best, session) =>
        session.percentage > best.percentage ? session : best
        , history[0]);

    const bestStreak = history.reduce((best, session) =>
        session.streak > best ? session.streak : best
        , history[0].streak || 0);

    const averagePercentage = Math.round(
        history.reduce((sum, s) => sum + s.percentage, 0) / history.length
    );

    return {
        bestScore: bestSession.score,
        bestTotal: bestSession.total,
        bestPercentage: bestSession.percentage,
        averagePercentage,
        totalGames: history.length,
        bestStreak
    };
}
