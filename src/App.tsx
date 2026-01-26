// ============================================================================
// App Component - Root application component
// ============================================================================

import { Component, createSignal, onMount, Show } from 'solid-js';
import { MainLayout } from './components/Layout';
import { FirstLaunchSetup } from './components/Setup/FirstLaunchSetup';
import { historyStore } from './stores';

const App: Component = () => {
  const [showSetup, setShowSetup] = createSignal(false);
  const [isReady, setIsReady] = createSignal(false);

  onMount(async () => {
    // Check if first launch setup is needed
    const setupComplete = localStorage.getItem('setup_complete');

    if (!setupComplete) {
      // First launch - show setup screen
      setShowSetup(true);
    } else {
      // Setup already done - proceed to main app
      await initializeApp();
      setIsReady(true);
    }
  });

  async function initializeApp() {
    try {
      await historyStore.init();
      console.log('Smart Storage AI initialized');
    } catch (error) {
      console.error('Failed to initialize app:', error);
    }
  }

  async function handleSetupComplete() {
    setShowSetup(false);
    await initializeApp();
    setIsReady(true);
  }

  return (
    <Show
      when={!showSetup()}
      fallback={<FirstLaunchSetup onComplete={handleSetupComplete} />}
    >
      <Show when={isReady()} fallback={<div class="loading">Loading...</div>}>
        <MainLayout />
      </Show>
    </Show>
  );
};

export default App;
