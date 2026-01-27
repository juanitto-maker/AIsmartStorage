// ============================================================================
// App Component - Root application component
// ============================================================================

import { Component, createSignal, onMount, Show } from 'solid-js';
import { MainLayout } from './components/Layout';
import { FirstLaunchSetup } from './components/Setup/FirstLaunchSetup';
import { historyStore, fileStore } from './stores';
import { requestStoragePermissions, isNativePlatform } from './utils/fileScanner';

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
      // Request storage permissions on native platforms
      if (isNativePlatform()) {
        console.log('Requesting storage permissions...');
        const hasPermission = await requestStoragePermissions();

        if (!hasPermission) {
          console.error('Storage permission denied');
          alert('Storage permission is required to browse your files. Please grant permission in settings.');
          return;
        }

        console.log('Storage permission granted');
      }

      // Initialize file scanning
      console.log('Scanning device storage...');
      await fileStore.initializeFiles();
      console.log('File scanning complete');

      // Initialize history
      await historyStore.init();
      console.log('Smart Storage AI initialized');
    } catch (error) {
      console.error('Failed to initialize app:', error);
      alert('Failed to initialize app: ' + (error instanceof Error ? error.message : 'Unknown error'));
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
      <Show when={isReady()} fallback={
        <div class="flex items-center justify-center h-screen bg-dark-900 text-dark-300 text-sm">
          Loading...
        </div>
      }>
        <MainLayout />
      </Show>
    </Show>
  );
};

export default App;
