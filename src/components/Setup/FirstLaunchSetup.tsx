import { createSignal, onMount, Show } from 'solid-js';
import { downloadModel, type DownloadProgress } from '../../lib/modelDownloader';
import { detectCapabilities } from '../../lib/systemCapabilities';
import { formatBytes } from '../../lib/systemCapabilities';
import { getModel } from '../../lib/modelRegistry';

/**
 * First Launch Setup Screen
 *
 * Automatically downloads required AI models on first app launch.
 * Shows progress and allows user to skip (use app without AI).
 */

export function FirstLaunchSetup(props: { onComplete: () => void }) {
  const [step, setStep] = createSignal<'welcome' | 'downloading' | 'complete'>('welcome');
  const [progress, setProgress] = createSignal<DownloadProgress | null>(null);
  const [error, setError] = createSignal<string | null>(null);
  const [isWiFi, setIsWiFi] = createSignal(true);
  const [canSkip, setCanSkip] = createSignal(true);

  // Get model info from registry
  const modelInfo = getModel('smollm2-135m');

  onMount(async () => {
    // Detect network type
    const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
    if (connection) {
      const effectiveType = connection.effectiveType;
      setIsWiFi(effectiveType === 'wifi' || effectiveType === '4g');
    }

    // Check if models already downloaded
    const isSetupComplete = localStorage.getItem('setup_complete');
    if (isSetupComplete === 'true') {
      props.onComplete();
      return;
    }
  });

  async function startSetup() {
    setStep('downloading');
    setError(null);

    try {
      // Download SmolLM2 (required for AI features)
      const success = await downloadModel('smollm2-135m', (p) => {
        setProgress(p);
      });

      if (!success) {
        throw new Error('Download failed');
      }

      // Mark setup as complete
      localStorage.setItem('setup_complete', 'true');
      setStep('complete');

      // Auto-proceed after 1 second
      setTimeout(() => {
        props.onComplete();
      }, 1000);

    } catch (err) {
      console.error('Setup failed:', err);
      setError(err instanceof Error ? err.message : 'Download failed');
      setCanSkip(true);
    }
  }

  function skipSetup() {
    // Mark as "skipped" so we don't show this screen again
    localStorage.setItem('setup_complete', 'skipped');
    props.onComplete();
  }

  return (
    <div class="first-launch-setup min-h-screen bg-dark-900 flex items-center justify-center p-6">
      <div class="setup-card bg-dark-800 rounded-2xl p-8 max-w-md w-full border border-dark-700 shadow-2xl max-h-[90vh] overflow-y-auto">

        {/* Welcome Step */}
        <Show when={step() === 'welcome'}>
          <div class="text-center">
            <div class="icon text-6xl mb-4">🎉</div>
            <h1 class="text-3xl font-bold mb-2">Welcome to Smart Storage AI!</h1>
            <p class="text-dark-400 mb-6">
              Your privacy-first file organizer powered by local AI
            </p>

            <div class="features mb-8 text-left space-y-3">
              <div class="flex items-start gap-3">
                <span class="text-2xl">💬</span>
                <div>
                  <h3 class="font-semibold">AI Chat Assistant</h3>
                  <p class="text-sm text-dark-400">Natural language file organization</p>
                </div>
              </div>
              <div class="flex items-start gap-3">
                <span class="text-2xl">🔒</span>
                <div>
                  <h3 class="font-semibold">100% Private</h3>
                  <p class="text-sm text-dark-400">All processing happens on your device</p>
                </div>
              </div>
              <div class="flex items-start gap-3">
                <span class="text-2xl">⚡</span>
                <div>
                  <h3 class="font-semibold">Fast & Offline</h3>
                  <p class="text-sm text-dark-400">Works without internet connection</p>
                </div>
              </div>
            </div>

            <div class="setup-info mb-6 p-4 bg-dark-700 rounded-lg text-left">
              <h3 class="font-semibold mb-2">Quick Setup Required</h3>
              <p class="text-sm text-dark-400 mb-3">
                Download the core AI assistant for smart file organization:
              </p>
              <div class="flex items-center justify-between text-sm">
                <span>{modelInfo.name} (Text AI)</span>
                <span class="font-mono text-accent-primary">{modelInfo.sizeHuman}</span>
              </div>
              <p class="text-xs text-dark-500 mt-2">
                Optional modules (image/audio search) available later in Settings
              </p>
              <Show when={!isWiFi()}>
                <div class="mt-3 text-yellow-400 text-sm flex items-start gap-2">
                  <span>⚠️</span>
                  <span>Not on WiFi. Mobile data will be used.</span>
                </div>
              </Show>
            </div>

            <div class="actions space-y-3">
              <button
                onClick={startSetup}
                class="w-full btn btn-primary py-3 text-lg font-semibold"
              >
                Start Setup ({modelInfo.sizeHuman})
              </button>
              <button
                onClick={skipSetup}
                class="w-full btn btn-secondary py-2 text-sm"
              >
                Skip (AI features disabled)
              </button>
            </div>

            <p class="text-xs text-dark-500 mt-4">
              Download happens once. Models are cached for offline use.
            </p>
          </div>
        </Show>

        {/* Downloading Step */}
        <Show when={step() === 'downloading'}>
          <div class="text-center">
            <div class="icon text-6xl mb-4 animate-pulse">📥</div>
            <h2 class="text-2xl font-bold mb-2">Setting Up Your AI...</h2>
            <p class="text-dark-400 mb-6">
              Downloading {modelInfo.name} ({modelInfo.sizeHuman})
            </p>

            <Show when={progress()}>
              <div class="progress-section mb-6">
                {/* Progress Bar */}
                <div class="progress-bar bg-dark-700 rounded-full h-3 overflow-hidden mb-2">
                  <div
                    class="progress-fill bg-accent-primary h-full transition-all duration-300"
                    style={{ width: `${progress()!.progress}%` }}
                  />
                </div>

                {/* Progress Text */}
                <div class="flex items-center justify-between text-sm text-dark-400">
                  <span>{progress()!.progress}%</span>
                  <span>
                    {formatBytes(progress()!.downloaded)} / {formatBytes(progress()!.total)}
                  </span>
                </div>

                {/* Status */}
                <div class="mt-4 text-center">
                  <Show
                    when={progress()!.status === 'verifying'}
                    fallback={
                      <span class="text-dark-400">
                        Downloading... This may take a few minutes.
                      </span>
                    }
                  >
                    <span class="text-accent-primary">
                      ✓ Verifying download...
                    </span>
                  </Show>
                </div>
              </div>
            </Show>

            <Show when={error()}>
              <div class="error bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-4">
                <div class="text-red-400 text-sm mb-2">
                  ❌ {error()}
                </div>
                <button
                  onClick={startSetup}
                  class="text-sm text-red-400 hover:text-red-300 underline"
                >
                  Retry
                </button>
              </div>
            </Show>

            <Show when={canSkip()}>
              <button
                onClick={skipSetup}
                class="text-sm text-dark-500 hover:text-dark-400 mt-4"
              >
                Skip and use manual organization
              </button>
            </Show>

            <div class="tips mt-6 p-4 bg-dark-700 rounded-lg text-left">
              <h4 class="text-sm font-semibold mb-2">💡 While You Wait...</h4>
              <ul class="text-xs text-dark-400 space-y-1">
                <li>• This download happens once</li>
                <li>• Model is cached for offline use</li>
                <li>• You can add more AI modules later in Settings</li>
              </ul>
            </div>
          </div>
        </Show>

        {/* Complete Step */}
        <Show when={step() === 'complete'}>
          <div class="text-center">
            <div class="icon text-6xl mb-4 animate-bounce">✅</div>
            <h2 class="text-2xl font-bold mb-2">All Set!</h2>
            <p class="text-dark-400 mb-6">
              Your AI assistant is ready to help organize your files
            </p>

            <button
              onClick={() => props.onComplete()}
              class="w-full btn btn-primary py-3 text-lg font-semibold"
            >
              Get Started
            </button>
          </div>
        </Show>

      </div>
    </div>
  );
}
