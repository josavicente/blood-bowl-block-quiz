import { useState } from 'react';
import { useQuiz } from './hooks/useQuiz';
import { Header } from './components/Header';
import { RulesBar } from './components/RulesBar';
import { PitchGrid } from './components/PitchGrid';
import { StrengthDisplay } from './components/StrengthDisplay';
import { AnswerSection } from './components/AnswerSection';
import { Feedback } from './components/Feedback';
import { GameOver } from './components/GameOver';
import { Scoreboard } from './components/Scoreboard';
import { FrenzyPushTab } from './components/FrenzyPushTab';
import { useLanguage } from './hooks/useLanguage';
import './App.css';

function App() {
  const { t } = useLanguage();
  const [view, setView] = useState('quiz');
  const quiz = useQuiz();

  const handleViewScoreboard = () => {
    quiz.restart();
    setView('scoreboard');
  };

  return (
    <div className="app-container">
      <Header
        score={quiz.score}
        currentRound={quiz.currentRound}
        totalRounds={quiz.totalRounds}
        view={view}
        onViewChange={setView}
      />

      {view === 'quiz' ? (
        <main className="main-content">
          <div className="quiz-settings">
            <div className="setting-item">
              <label>{t('player_count_label')}</label>
              <div className="setting-options">
                {[null, 1, 2, 3].map(count => (
                  <button
                    key={count === null ? 'random' : count}
                    className={`setting-btn ${quiz.playerCount === count ? 'active' : ''}`}
                    onClick={() => quiz.setPlayerCount(count)}
                  >
                    {count === null ? t('player_count_random') : count}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <RulesBar />

          <section className="scenario-section">
            <PitchGrid
              scenario={quiz.scenario}
              selectedAttackerAssists={quiz.selectedAttackerAssists}
              selectedDefenderAssists={quiz.selectedDefenderAssists}
              onToggleAttackerAssist={quiz.toggleAttackerAssist}
              onToggleDefenderAssist={quiz.toggleDefenderAssist}
              disabled={!!quiz.feedback}
            />
            <StrengthDisplay
              scenario={quiz.scenario}
              selectedAttackerAssists={quiz.selectedAttackerAssists}
              selectedDefenderAssists={quiz.selectedDefenderAssists}
            />
          </section>

          <AnswerSection
            selectedDice={quiz.selectedDice}
            setSelectedDice={quiz.setSelectedDice}
            selectedChooser={quiz.selectedChooser}
            setSelectedChooser={quiz.setSelectedChooser}
            canSubmit={quiz.canSubmit}
            onSubmit={quiz.checkAnswer}
          />

          {quiz.feedback && (
            <Feedback
              isCorrect={quiz.feedback.isCorrect}
              explanation={quiz.feedback.explanation}
              onNext={quiz.nextRound}
            />
          )}

          {quiz.isGameOver && (
            <GameOver
              score={quiz.score}
              total={quiz.totalRounds}
              onRestart={quiz.restart}
              onViewScoreboard={handleViewScoreboard}
            />
          )}
        </main>
      ) : view === 'frenzy' ? (
        <main className="main-content">
          <FrenzyPushTab />
        </main>
      ) : (
        <Scoreboard />
      )}
    </div>
  );
}

export default App;
