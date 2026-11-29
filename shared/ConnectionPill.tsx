import React, { useState } from 'react';
import { Wifi, WifiOff, Settings2, Check } from 'lucide-react';
import { useRestoClientStore } from './createRestoClientStore';

interface Props {
  role: string;
  dark?: boolean;
}

export function ConnectionPill({ role, dark = false }: Props) {
  const { connected, serverUrl, setServerUrl } = useRestoClientStore();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(serverUrl);

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (draft.trim()) setServerUrl(draft.trim(), role);
    setEditing(false);
  }

  if (editing) {
    return (
      <form onSubmit={save} className="flex items-center gap-1">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className={`text-xs px-2 py-1 rounded border w-44 focus:outline-none ${
            dark
              ? 'bg-slate-800 border-slate-600 text-slate-100 focus:border-[#007AFF]'
              : 'bg-white border-slate-300 text-slate-800 focus:border-[#007AFF]'
          }`}
          placeholder="http://192.168.1.10:4000"
        />
        <button
          type="submit"
          className="p-1 rounded bg-[#007AFF] text-white"
          title="Connect"
        >
          <Check size={12} />
        </button>
      </form>
    );
  }

  return (
    <button
      onClick={() => {
        setDraft(serverUrl);
        setEditing(true);
      }}
      title={`Server: ${serverUrl} (Click to configure LAN IP)`}
      className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs font-medium transition-colors ${
        connected
          ? dark
            ? 'bg-[#34C759]/10 border-[#34C759]/40 text-[#34C759]'
            : 'bg-[#34C759]/10 border-[#34C759]/40 text-[#238A3D]'
          : dark
            ? 'bg-[#FF5A52]/10 border-[#FF5A52]/40 text-[#FF5A52]'
            : 'bg-[#FF5A52]/10 border-[#FF5A52]/40 text-[#FF5A52]'
      }`}
    >
      {connected ? <Wifi size={12} /> : <WifiOff size={12} />}
      <span>{connected ? 'Live Sync' : 'Disconnected'}</span>
      <Settings2 size={11} className="opacity-60" />
    </button>
  );
}
