import { useEffect, useRef, useState } from 'react';
import {
  Code2,
  Github,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Smartphone,
  Upload,
} from 'lucide-react';
import { CodeModal } from './components/CodeModal';
import { ImportModal } from './components/ImportModal';
import { Preview } from './components/Preview';
import { SettingsPanel, SettingsTab } from './components/SettingsPanel';
import { DEFAULT_CONFIG } from './constants';
import { Config } from './types';
import {
  clearSavedConfig,
  getBrowserTimezone,
  loadSavedConfig,
  saveConfig,
} from './utils/widgetUtils';

function getInitialConfig(): Config {
  const defaultWithLocalTz: Config = {
    ...DEFAULT_CONFIG,
    workingHours: {
      ...DEFAULT_CONFIG.workingHours,
      timezone: getBrowserTimezone(),
    },
  };
  return loadSavedConfig(defaultWithLocalTz);
}

export default function App() {
  const [config, setConfig] = useState<Config>(getInitialConfig);
  const [activeTab, setActiveTab] = useState<SettingsTab>('quick');
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'customize' | 'preview'>(
    'customize',
  );
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveConfig(config);
  }, [config]);

  const showTransientStatus = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleReset = () => {
    clearSavedConfig();
    setConfig({
      ...DEFAULT_CONFIG,
      workingHours: {
        ...DEFAULT_CONFIG.workingHours,
        timezone: getBrowserTimezone(),
      },
    });
    setActiveTab('quick');
    showTransientStatus('Reset to default settings.');
  };

  const handleImportConfig = (imported: Config) => {
    setConfig(imported);
    setActiveTab('quick');
    showTransientStatus('Loaded settings from your existing snippet.');
  };

  const handleFixPhoneFromModal = () => {
    setIsCodeModalOpen(false);
    setMobileView('customize');
    setActiveTab('quick');
    setTimeout(() => {
      phoneInputRef.current?.focus();
      phoneInputRef.current?.select();
    }, 50);
  };

  return (
    <div className="flex min-h-dvh w-full flex-col overflow-hidden bg-slate-50 font-sans text-slate-900 lg:h-screen lg:min-h-0 lg:flex-row">
      <aside
        className={`z-10 w-full flex-shrink-0 flex-col border-b border-slate-200 bg-white lg:flex lg:h-screen lg:w-[440px] lg:border-r lg:border-b-0 ${
          mobileView === 'customize' ? 'flex h-dvh' : 'flex h-auto'
        }`}
      >
        {/* Clean single-row workspace header */}
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[#25D366]"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="white">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
              </svg>
            </div>
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
              WhatsWidget
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setIsCodeModalOpen(true)}
            className="flex min-h-9 flex-shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 whitespace-nowrap"
          >
            <Code2 size={15} aria-hidden="true" />
            Get Code
          </button>
        </header>

        {/* Mobile Customize / Preview Switcher */}
        <nav
          aria-label="Mobile workspace view"
          className="grid grid-cols-2 gap-1 border-b border-slate-200 bg-slate-100 p-1.5 lg:hidden"
        >
          <button
            type="button"
            aria-pressed={mobileView === 'customize'}
            onClick={() => setMobileView('customize')}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              mobileView === 'customize'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            <Settings2 size={16} aria-hidden="true" />
            Customize
          </button>
          <button
            type="button"
            aria-pressed={mobileView === 'preview'}
            onClick={() => setMobileView('preview')}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              mobileView === 'preview'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            <Smartphone size={16} aria-hidden="true" />
            Preview
          </button>
        </nav>

        {/* Main settings panel */}
        <div
          className={`${mobileView === 'customize' ? 'flex-1' : 'hidden'} min-h-0 overflow-hidden lg:block lg:flex-1`}
        >
          <SettingsPanel
            config={config}
            setConfig={setConfig}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            phoneInputRef={phoneInputRef}
          />
        </div>

        {/* Utility & Legal Footer */}
        <footer
          className={`${mobileView === 'customize' ? 'block' : 'hidden'} border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 lg:block`}
        >
          {statusMessage && (
            <p
              role="status"
              className="mb-2 text-xs font-medium text-emerald-700"
            >
              {statusMessage}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(true)}
                className="inline-flex items-center gap-1.5 font-medium text-slate-700 underline-offset-4 hover:text-slate-950 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 whitespace-nowrap"
              >
                <Upload size={13} aria-hidden="true" />
                Load Snippet
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 font-medium text-slate-600 underline-offset-4 hover:text-slate-950 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 whitespace-nowrap"
              >
                <RotateCcw size={13} aria-hidden="true" />
                Reset
              </button>
            </div>

            <div className="flex items-center gap-3">
              <a
                href="https://github.com/mralexgarrido/whatswidget"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-slate-600 underline-offset-4 hover:text-slate-950 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 whitespace-nowrap"
              >
                <Github size={13} aria-hidden="true" />
                View on GitHub
              </a>
              <a
                href="https://github.com/mralexgarrido/whatswidget/blob/main/PRIVACY.md"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-slate-600 underline-offset-4 hover:text-slate-950 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 whitespace-nowrap"
              >
                <ShieldCheck size={13} aria-hidden="true" />
                Privacy
              </a>
            </div>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            Auto-saved in this browser · Independent project, not affiliated
            with WhatsApp or Meta.
          </p>
        </footer>
      </aside>

      <main
        aria-label="Widget preview"
        className={`${mobileView === 'preview' ? 'relative flex-1' : 'hidden'} min-h-0 overflow-hidden bg-slate-100 lg:relative lg:block lg:min-h-0 lg:flex-1`}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="relative z-0 h-full">
          <Preview config={config} />
        </div>
      </main>

      {isCodeModalOpen && (
        <CodeModal
          config={config}
          onClose={() => setIsCodeModalOpen(false)}
          onFixPhone={handleFixPhoneFromModal}
        />
      )}

      {isImportModalOpen && (
        <ImportModal
          onImport={handleImportConfig}
          onClose={() => setIsImportModalOpen(false)}
        />
      )}
    </div>
  );
}
