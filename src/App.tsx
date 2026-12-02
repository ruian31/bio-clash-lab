import { useState } from 'react';
import { SORT_DECKS } from './data/sortData';
import { CHAIN_TOPICS } from './data/chainData';
import type { BioSettings, BioStage, ImmuneQuestion } from './types/bio';
import {
  loadBioSettings,
  loadCustomQuestions,
  saveBioSettings,
  saveCustomQuestions,
} from './utils/bioHelpers';
import { bioSound } from './audio/bioSound';
import { BioLobby } from './components/BioLobby';
import { BioQuestionModal } from './components/BioQuestionModal';
import { AnatomyPinpointArena } from './components/AnatomyPinpointArena';
import { BioSortArena } from './components/BioSortArena';
import { BioChainArena } from './components/BioChainArena';
import { ImmuneDefenseArena } from './components/ImmuneDefenseArena';
import { DnaRushArena } from './components/DnaRushArena';

export function App() {
  const [screen, setScreen] = useState<'lobby' | 'arena'>('lobby');
  const [settings, setSettings] = useState<BioSettings>(() => loadBioSettings());
  const [customQuestions, setCustomQuestions] = useState<ImmuneQuestion[]>(() =>
    loadCustomQuestions(),
  );
  const [questionStudioOpen, setQuestionStudioOpen] = useState(false);

  const updateSettings = (patch: Partial<BioSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveBioSettings(next);
      bioSound.configure({ sfxEnabled: next.sfxEnabled, bgmEnabled: next.bgmEnabled });
      return next;
    });
  };

  const handleStageChange = (stage: BioStage) => {
    const firstDeck = SORT_DECKS.find((d) => d.stage === stage);
    const firstChain = CHAIN_TOPICS.find((c) => c.stage === stage);
    updateSettings({
      stage,
      sortDeckId: firstDeck ? firstDeck.id : settings.sortDeckId,
      chainId: firstChain ? firstChain.id : settings.chainId,
      dnaRule: stage === 'junior' ? 'replication' : settings.dnaRule,
    });
  };

  const handleSaveCustomQuestions = (next: ImmuneQuestion[]) => {
    setCustomQuestions(next);
    saveCustomQuestions(next);
  };

  const handleStart = () => {
    bioSound.unlock();
    bioSound.configure({ sfxEnabled: settings.sfxEnabled, bgmEnabled: settings.bgmEnabled });
    setScreen('arena');
  };

  const handleExit = () => {
    bioSound.stopBgm();
    setScreen('lobby');
  };

  const handleToggleBgm = () => {
    const nextBgm = !settings.bgmEnabled;
    updateSettings({ bgmEnabled: nextBgm });
    if (nextBgm) {
      bioSound.unlock();
      bioSound.startBgm();
    } else {
      bioSound.stopBgm();
    }
  };

  if (screen === 'lobby') {
    return (
      <>
        <BioLobby
          settings={settings}
          customQuestions={customQuestions}
          onChange={updateSettings}
          onChangeStage={handleStageChange}
          onStart={handleStart}
          onOpenQuestionStudio={() => setQuestionStudioOpen(true)}
        />
        {questionStudioOpen && (
          <BioQuestionModal
            initialStage={settings.stage}
            customQuestions={customQuestions}
            onSaveCustom={handleSaveCustomQuestions}
            onClose={() => setQuestionStudioOpen(false)}
          />
        )}
      </>
    );
  }

  switch (settings.mode) {
    case 'anatomy':
      return (
        <AnatomyPinpointArena
          settings={settings}
          onExit={handleExit}
          onToggleBgm={handleToggleBgm}
        />
      );
    case 'sort':
      return (
        <BioSortArena
          settings={settings}
          onExit={handleExit}
          onToggleBgm={handleToggleBgm}
        />
      );
    case 'chain':
      return (
        <BioChainArena
          settings={settings}
          onExit={handleExit}
          onToggleBgm={handleToggleBgm}
        />
      );
    case 'immune':
      return (
        <ImmuneDefenseArena
          settings={settings}
          customQuestions={customQuestions}
          onExit={handleExit}
          onToggleBgm={handleToggleBgm}
        />
      );
    case 'dna':
      return (
        <DnaRushArena
          settings={settings}
          onExit={handleExit}
          onToggleBgm={handleToggleBgm}
        />
      );
  }
}
