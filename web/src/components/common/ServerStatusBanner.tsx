import React from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { useConnectivityStore } from '../../stores/connectivity.store';
import { useT } from '../../stores/language.store';

export default function ServerStatusBanner() {
  const { status, lastError, checkServerConnection } = useConnectivityStore();
  const { language } = useT();

  if (status !== 'offline') return null;

  return (
    <div
      data-testid="web-server-offline-banner"
      className="flex items-center justify-between gap-3 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-300 dark:border-amber-800 px-4 py-2.5 text-xs font-semibold text-amber-900 dark:text-amber-200"
    >
      <div className="flex items-center gap-2 min-w-0">
        <WifiOff className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <span className="truncate">
          {lastError ||
            (language === 'vi'
              ? 'Không thể kết nối tới máy chủ Nomadix (cổng 5001).'
              : 'Cannot connect to Nomadix backend server (port 5001).')}
        </span>
      </div>
      <button
        type="button"
        onClick={() => checkServerConnection()}
        className="inline-flex items-center gap-1.5 rounded-full bg-amber-900 dark:bg-amber-400 text-white dark:text-slate-950 px-3 py-1 text-[11px] font-bold hover:opacity-90 shrink-0"
      >
        <RefreshCw className="w-3 h-3" />
        {language === 'vi' ? 'Thử lại' : 'Retry'}
      </button>
    </div>
  );
}
