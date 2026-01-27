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
  const [initError, setInitError] = createSignal<string | null>(null);

  onMount(async () => {
    // Check if first launch setup is needed
    const setupComplete = localStorage.getItem('setup_complete');

    if (!setupComplete) {
      // First launch - show setup screen
      setShowSetup(true);
    } else {
      // Setup already done - proceed to main app
      await initializeApp();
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
          setInitError('Storage permission is required to browse your files. Please grant permission in settings.');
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
      setIsReady(true);
    } catch (error) {
      console.error('Failed to initialize app:', error);
      setInitError(error instanceof Error ? error.message : 'Failed to initialize app');
    }
  }

  async function handleSetupComplete() {
    setShowSetup(false);
    await initializeApp();
  }

  return (
    <Show
      when={!showSetup()}
      fallback={<FirstLaunchSetup onComplete={handleSetupComplete} />}
    >
      <Show when={initError()}>
        <div class="flex items-center justify-center h-screen bg-dark-900 p-6">
          <div class="bg-dark-800 border border-accent-danger/30 rounded-xl p-6 max-w-md text-center">
            <div class="text-accent-danger text-lg font-semibold mb-2">Initialization Error</div>
            <p class="text-dark-300 text-sm mb-4">{initError()}</p>
            <button
              onClick={() => { setInitError(null); initializeApp(); }}
              class="px-4 py-2 bg-accent-primary hover:bg-accent-primary/90 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </Show>
      <Show when={!initError() && isReady()}>
        <MainLayout />
      </Show>
      <Show when={!initError() && !isReady()}>
        <div class="flex items-center justify-center h-screen bg-dark-900 text-dark-300 text-sm">
          Loading...
        </div>
      </Show>
    </Show>
  );
};

export default App;
