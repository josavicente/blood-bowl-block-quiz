import { useEffect, useMemo, useState } from 'react';
import { generateFrenzyScenario } from '../utils/scenarios';
import { validateFrenzySequence } from '../utils/frenzyValidation';
import { useFrenzySelection } from '../hooks/useFrenzySelection';
import { useFrenzyQuiz } from '../hooks/useFrenzyQuiz';
import { FrenzyPitchGrid } from './FrenzyPitchGrid';
import { Feedback } from './Feedback';
import { useLanguage } from '../hooks/useLanguage';
import { computePreviewScenario } from './frenzyPreview';
import './FrenzyPushTab.css';

function buildPlayerLabels(scenario) {
    const labels = new Map();
    if (scenario?.attacker) {
        labels.set(scenario.attacker.id, 'A1');
    }
    scenario?.attackerTeamPlayers?.forEach((player, index) => {
        labels.set(player.id, `A${index + 2}`);
    });
    if (scenario?.defender) {
        labels.set(scenario.defender.id, 'D1');
    }
    scenario?.defenderTeamPlayers?.forEach((player, index) => {
        labels.set(player.id, `D${index + 2}`);
    });
    return labels;
}

export function FrenzyPushTab() {
    const { t } = useLanguage();
    const boardSize = 'full';
    const [attackerCount, setAttackerCount] = useState(4);
    const [defenderCount, setDefenderCount] = useState(4);
    const allowedSkills = ['Frenzy'];
    const [practiceMode, setPracticeMode] = useState('surf');
    const [scenario, setScenario] = useState(() =>
        generateFrenzyScenario({
            boardSize: 'half',
            attackerCount: 3,
            defenderCount: 4,
            allowedSkills: ['Frenzy'],
            practiceMode: 'surf'
        })
    );
    const selection = useFrenzySelection(scenario);
    const quiz = useFrenzyQuiz();
    const [feedback, setFeedback] = useState(null);
    const playerLabels = useMemo(() => buildPlayerLabels(scenario), [scenario]);
    const preview = useMemo(() => computePreviewScenario(scenario, selection), [
        scenario,
        selection.selectedBlockerId,
        selection.selectedTargetId,
        selection.selectedPushDestination,
        selection.secondPushDestination
    ]);

    const gridSize = 11;
    const maxAttackers = useMemo(
        () => (gridSize === 5 ? 5 : Math.min(11, Math.floor(gridSize * gridSize / 2))),
        [gridSize]
    );
    const maxDefenders = useMemo(
        () => (gridSize === 5 ? 5 : Math.min(11, Math.floor(gridSize * gridSize / 2))),
        [gridSize]
    );

    useEffect(() => {
        const nextAttackerCount = Math.min(Math.max(attackerCount, 4), maxAttackers);
        const nextDefenderCount = Math.min(Math.max(defenderCount, 4), maxDefenders);
        const countsChanged = nextAttackerCount !== attackerCount || nextDefenderCount !== defenderCount;

        if (countsChanged) {
            setAttackerCount(nextAttackerCount);
            setDefenderCount(nextDefenderCount);
            return;
        }

        setScenario(generateFrenzyScenario({
            boardSize,
            attackerCount,
            defenderCount,
            allowedSkills,
            practiceMode,
            allowNoChain: false
        }));
        selection.resetSelection();
        quiz.resetQuiz();
        setFeedback(null);
    }, [attackerCount, boardSize, defenderCount, maxAttackers, maxDefenders, practiceMode]);

    const handleReset = () => {
        selection.resetSelection();
        setScenario(generateFrenzyScenario({
            boardSize,
            attackerCount,
            defenderCount,
            allowedSkills,
            practiceMode,
            allowNoChain: false
        }));
        quiz.resetQuiz();
        setFeedback(null);
    };

    const handleSubmit = () => {
        const attempt = {
            blockerId: selection.selectedBlockerId,
            targetId: selection.selectedTargetId,
            pushDestination: selection.selectedPushDestination,
            secondPushDestination: selection.secondPushDestination
        };
        if (!attempt.blockerId || !attempt.targetId || !attempt.pushDestination) {
            setFeedback({
                isCorrect: false,
                explanation: t('frenzy_feedback_missing')
            });
            return;
        }

        const result = validateFrenzySequence(scenario, attempt);
        const reasonMap = {
            invalid_blocker: t('frenzy_feedback_invalid_blocker'),
            invalid_target: t('frenzy_feedback_invalid_target'),
            not_adjacent: t('frenzy_feedback_not_adjacent'),
            invalid_push: t('frenzy_feedback_invalid_push'),
            invalid_chain: t('frenzy_feedback_invalid_chain'),
            objective_failed: t('frenzy_feedback_objective_failed')
        };
        const formatPosition = (pos) => {
            if (!pos) return t('frenzy_step_select');
            if (pos.offboard) return t('frenzy_push_offboard');
            return `R${pos.row + 1}C${pos.col + 1}`;
        };
        const formatDestination = (destination) => {
            if (!destination) return t('frenzy_step_select');
            if (destination.offboard) return t('frenzy_push_offboard');
            return `R${destination.row + 1}C${destination.col + 1}`;
        };
        const formatPlayerLabel = (player) => {
            if (!player) return t('frenzy_feedback_unknown');
            const label = playerLabels.get(player.id) || player.id;
            return `${player.team === 'attacker' ? t('legend_atk') : t('legend_def')} ${label} (${formatPosition(player.position)})`;
        };
        const blocker = scenario?.attacker;
        const target = scenario?.defenderTeamPlayers?.find(player => player.id === attempt.targetId)
            || scenario?.defender;
        const sequenceLines = [
            t('frenzy_feedback_sequence'),
            `${t('frenzy_feedback_blocker')}: ${formatPlayerLabel(blocker)}`,
            `${t('frenzy_feedback_target')}: ${formatPlayerLabel(target)}`,
            `${t('frenzy_feedback_push1')}: ${formatDestination(attempt.pushDestination)}`,
            `${t('frenzy_feedback_push2')}: ${formatDestination(attempt.secondPushDestination)}`
        ];
        const objectiveLine = scenario?.rules?.practiceMode === 'surf'
            ? t('frenzy_objective_surf')
            : t('frenzy_objective_expose');

        setFeedback({
            isCorrect: result.isValid,
            explanation: [
                result.isValid
                    ? t('frenzy_feedback_correct')
                    : reasonMap[result.reason] || t('frenzy_feedback_incorrect'),
                objectiveLine,
                ...sequenceLines
            ].join('\n')
        });
        quiz.registerResult(result.isValid);
    };

    const handleNext = () => {
        selection.resetSelection();
        setScenario(generateFrenzyScenario({
            boardSize,
            attackerCount,
            defenderCount,
            allowedSkills,
            practiceMode,
            allowNoChain: false
        }));
        setFeedback(null);
    };

    return (
        <section className="frenzy-tab">
            <div className="quiz-settings frenzy-settings">
                <div className="setting-item">
                    <label>{t('frenzy_practice_label')}</label>
                    <div className="setting-options">
                        {['surf', 'expose'].map(mode => (
                            <button
                                key={mode}
                                className={`setting-btn ${practiceMode === mode ? 'active' : ''}`}
                                onClick={() => setPracticeMode(mode)}
                            >
                                {t(mode === 'surf' ? 'frenzy_practice_surf' : 'frenzy_practice_expose')}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="setting-item">
                    <label>{t('frenzy_attackers_label')}</label>
                    <div className="setting-options">
                        {Array.from({ length: 8 }, (_, idx) => idx + 4).map(count => (
                            <button
                                key={`atk-${count}`}
                                className={`setting-btn ${attackerCount === count ? 'active' : ''}`}
                                onClick={() => setAttackerCount(count)}
                                disabled={count < 4 || count > maxAttackers}
                            >
                                {count}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="setting-item">
                    <label>{t('frenzy_defenders_label')}</label>
                    <div className="setting-options">
                        {Array.from({ length: 8 }, (_, idx) => idx + 4).map(count => (
                            <button
                                key={`def-${count}`}
                                className={`setting-btn ${defenderCount === count ? 'active' : ''}`}
                                onClick={() => setDefenderCount(count)}
                                disabled={count > maxDefenders}
                            >
                                {count}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="frenzy-scoreboard">
                <div className="score-item">
                    <span className="score-label">{t('score_label')}</span>
                    <span className="score-value">{quiz.score}</span>
                </div>
                <div className="score-item">
                    <span className="score-label">{t('frenzy_streak_label')}</span>
                    <span className="score-value">{quiz.streak}</span>
                </div>
                <div className="score-item">
                    <span className="score-label">{t('round_label')}</span>
                    <span className="score-value">{quiz.currentRound}</span>
                    <span className="score-total">/ {quiz.totalRounds}</span>
                </div>
            </div>

            <div className="frenzy-hint">
                <h3>{t('frenzy_objective_title')}</h3>
                <p>
                    {practiceMode === 'surf'
                        ? t('frenzy_objective_surf')
                        : t('frenzy_objective_expose')}
                </p>
                <p className="frenzy-hint-sub">{t('frenzy_objective_sequence')}</p>
            </div>

            <div className="frenzy-selection">
                <div className="frenzy-step">
                    <span className="step-label">{t('frenzy_step_blocker')}</span>
                    <span className="step-value">
                        {selection.selectedBlocker?.id || t('frenzy_step_select')}
                    </span>
                </div>
                <div className="frenzy-step">
                    <span className="step-label">{t('frenzy_step_target')}</span>
                    <span className="step-value">
                        {selection.selectedTarget?.id || t('frenzy_step_select')}
                    </span>
                </div>
                <div className="frenzy-step">
                    <span className="step-label">{t('frenzy_step_push')} 1</span>
                    <span className="step-value">
                        {selection.selectedPushDestination
                            ? selection.selectedPushDestination.offboard
                                ? t('frenzy_push_offboard')
                                : `${selection.selectedPushDestination.row},${selection.selectedPushDestination.col}`
                            : t('frenzy_step_select')}
                    </span>
                </div>
                <div className="frenzy-step">
                    <span className="step-label">{t('frenzy_step_push')} 2</span>
                    <span className="step-value">
                        {selection.secondPushDestination
                            ? selection.secondPushDestination.offboard
                                ? t('frenzy_push_offboard')
                                : `${selection.secondPushDestination.row},${selection.secondPushDestination.col}`
                            : selection.requiresSecondPush
                                ? t('frenzy_step_select')
                                : t('frenzy_step_chain_none')}
                    </span>
                </div>
                <button className="frenzy-reset" type="button" onClick={handleReset}>
                    {t('btn_reset')}
                </button>
                <button className="frenzy-submit" type="button" onClick={handleSubmit}>
                    {t('btn_check')}
                </button>
            </div>

            <FrenzyPitchGrid
                scenario={scenario}
                selection={selection}
                preview={preview}
                playerLabels={playerLabels}
                onSelectCell={selection.handleSelectCell}
            />

            {feedback && (
                <Feedback
                    isCorrect={feedback.isCorrect}
                    explanation={feedback.explanation}
                    onNext={handleNext}
                />
            )}
        </section>
    );
}
