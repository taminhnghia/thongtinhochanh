import { Component, ErrorInfo, ReactNode } from 'react';
import { LOCALE_DICTIONARIES } from '../i18n/LanguageContext';
import { AppLanguage, LANGUAGE_STORAGE_KEY } from '../i18n/types';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

function getSafeLocale(): AppLanguage {
  try {
    const docLang = document.documentElement.lang;
    if (docLang === 'en' || docLang === 'vi') return docLang;
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return saved === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi';
  }
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || '',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error.name, info.componentStack?.slice(0, 200));
  }

  render() {
    if (this.state.hasError) {
      const lang = getSafeLocale();
      const d = LOCALE_DICTIONARIES[lang];
      let friendlyNote = d.errors.boundaryGeneric;
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyNote = d.errors.boundaryPermissions;
      } else if (this.state.message.includes('Quota exceeded')) {
        friendlyNote = d.errors.boundaryQuota;
      }

      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E4E1DA] p-6 sm:p-8">
            <p className="text-xs font-semibold text-[#C8232C]">{d.errors.systemNotice}</p>
            <h1 className="font-serif text-2xl font-bold text-[#18181B] mt-1">
              {d.errors.boundaryTitle}
            </h1>
            <p className="text-sm text-[#44403C] mt-3 leading-relaxed">
              {friendlyNote}
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#C8232C] rounded cursor-pointer"
              >
                {d.common.retry}
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-xs font-medium text-[#44403C] border border-[#E4E1DA] rounded hover:bg-[#FAF9F6] cursor-pointer"
              >
                {d.common.reload}
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
