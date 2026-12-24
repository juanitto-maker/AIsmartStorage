import { Component, createSignal, onMount, Show } from 'solid-js';
import { downloadModel, type DownloadProgress } from '../../lib/modelDownloader';
import { getModel, formatBytes } from '../../lib/modelRegistry';

/**
 * First Launch Setup Screen
 *
 * Automatically downloads required AI models on first app launch.
 * Shows progress and allows user to skip (use app without AI).
 * Layout optimized to fit mobile screens without scrolling.
 */

export const FirstLaunchSetup: Component<{ onComplete: () => void }> = (props) => {
  const [step, setStep] = createSignal<'welcome' | 'downloading' | 'complete'>('welcome');
  const [progress, setProgress] = createSignal<DownloadProgress | null>(null);
  const [error, setError] = createSignal<string | null>(null);
  const [isWiFi, setIsWiFi] = createSignal(true);
  const [canSkip, setCanSkip] = createSignal(true);

  // Get model info from registry (hardcoded ID always exists)
  const modelInfo = getModel('smollm2-135m')!;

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
      let failure = 'Download failed';
      const success = await downloadModel('smollm2-135m', (p) => {
        setProgress(p);
        if (p.error) failure = `Download failed: ${p.error}`;
      });

      if (!success) {
        throw new Error(failure);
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
    <div class="first-launch-setup h-screen bg-dark-900 flex items-center justify-center p-3">
      <div class="setup-card bg-dark-800 rounded-2xl p-5 max-w-md w-full border border-dark-700 shadow-2xl">

        {/* Welcome Step */}
        <Show when={step() === 'welcome'}>
          <div class="text-center">
            <div class="text-4xl mb-2">🎉</div>
            <h1 class="text-2xl font-bold mb-1">Smart Storage AI</h1>
            <p class="text-dark-400 text-sm mb-4">
              A file organizer prototype that runs on your device
            </p>

            <div class="features mb-4 text-left space-y-2">
              <div class="flex items-center gap-2">
                <span class="text-lg">💬</span>
                <div>
                  <span class="font-semibold text-sm">Chat commands</span>
                  <span class="text-xs text-dark-400 ml-1">– Such as "organize by type"</span>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-lg">🔒</span>
                <div>
                  <span class="font-semibold text-sm">On your device</span>
                  <span class="text-xs text-dark-400 ml-1">– Your files are not uploaded</span>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-lg">👁️</span>
                <div>
                  <span class="font-semibold text-sm">Preview only</span>
                  <span class="text-xs text-dark-400 ml-1">– Nothing is moved or deleted</span>
                </div>
              </div>
            </div>

            <div class="setup-info mb-4 p-3 bg-dark-700 rounded-lg text-left">
              <h3 class="font-semibold text-sm mb-1">Quick Setup</h3>
              <p class="text-xs text-dark-400 mb-2">
                Optional: a small language model from Hugging Face. The chat commands work
                without it, and this version does not use it yet.
              </p>
              <div class="flex items-center justify-between text-xs">
                <span>{modelInfo.name}</span>
                <span class="font-mono text-accent-primary">{modelInfo.sizeHuman}</span>
              </div>
              <Show when={!isWiFi()}>
                <div class="mt-2 text-yellow-400 text-xs flex items-center gap-1">
                  <span>⚠️</span>
                  <span>Not on WiFi. Mobile data will be used.</span>
                </div>
              </Show>
            </div>

            <div class="actions space-y-2">
              <button
                onClick={startSetup}
                class="w-full btn btn-primary py-2.5 text-base font-semibold"
              >
                Start Setup ({modelInfo.sizeHuman})
              </button>
              <button
                onClick={skipSetup}
                class="w-full btn btn-secondary py-1.5 text-sm"
              >
                Skip
              </button>
            </div>

            <p class="text-xs text-dark-500 mt-3">
              One-time download, kept on your device.
            </p>
          </div>
        </Show>

        {/* Downloading Step */}
        <Show when={step() === 'downloading'}>
          <div class="text-center">
            <div class="text-4xl mb-2 animate-pulse">📥</div>
            <h2 class="text-xl font-bold mb-1">Downloading the model...</h2>
            <p class="text-dark-400 text-sm mb-4">
              Downloading {modelInfo.name} ({modelInfo.sizeHuman})
            </p>

            <Show when={progress()}>
              <div class="progress-section mb-4">
                <div class="progress-bar bg-dark-700 rounded-full h-2.5 overflow-hidden mb-1.5">
                  <div
                    class="progress-fill bg-accent-primary h-full transition-all duration-300"
                    style={{ width: `${progress()!.progress}%` }}
                  />
                </div>

                <div class="flex items-center justify-between text-xs text-dark-400">
                  <span>{progress()!.progress}%</span>
                  <span>
                    {formatBytes(progress()!.downloaded)} / {formatBytes(progress()!.total)}
                  </span>
                </div>

                <div class="mt-3 text-center">
                  <Show
                    when={progress()!.status === 'verifying'}
                    fallback={
                      <span class="text-xs text-dark-400">
                        Downloading... Please wait.
                      </span>
                    }
                  >
                    <span class="text-xs text-accent-primary">
                      Verifying download...
                    </span>
                  </Show>
                </div>
              </div>
            </Show>

            <Show when={error()}>
              <div class="error bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-3">
                <div class="text-red-400 text-xs mb-1">
                  {error()}
                </div>
                <button
                  onClick={startSetup}
                  class="text-xs text-red-400 hover:text-red-300 underline"
                >
                  Retry
                </button>
              </div>
            </Show>

            <Show when={canSkip()}>
              <button
                onClick={skipSetup}
                class="text-xs text-dark-500 hover:text-dark-400 mt-2"
              >
                Continue without waiting
              </button>
            </Show>

            <div class="tips mt-4 p-3 bg-dark-700 rounded-lg text-left">
              <h4 class="text-xs font-semibold mb-1">While you wait...</h4>
              <ul class="text-xs text-dark-400 space-y-0.5">
                <li>• One-time download, kept on your device</li>
                <li>• Your files stay where they are: the app only previews</li>
              </ul>
            </div>
          </div>
        </Show>

        {/* Complete Step */}
        <Show when={step() === 'complete'}>
          <div class="text-center">
            <div class="text-4xl mb-2 animate-bounce">✅</div>
            <h2 class="text-xl font-bold mb-1">All Set!</h2>
            <p class="text-dark-400 text-sm mb-4">
              The model is saved on your device
            </p>

            <button
              onClick={() => props.onComplete()}
              class="w-full btn btn-primary py-2.5 text-base font-semibold"
            >
              Get Started
            </button>
          </div>
        </Show>

      </div>
    </div>
  );
};
