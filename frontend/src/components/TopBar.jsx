import {
  GitPullRequest,
  GitBranch,
  Play,
  PanelLeftClose,
  PanelLeftOpen,
  Copy,
  Check,
  Network,
  FileDiff,
} from 'lucide-react';
import { useState } from 'react';

export default function TopBar({
  sidebarOpen,
  setSidebarOpen,
  activePreset,
  onSelectPreset,
  viewMode,
  setViewMode,
  onRunDiff,
  loading,
  summary,
  nodes,
}) {
  const [copied, setCopied] = useState(false);

  function handleCopyMarkdown() {
    const lines = [
      `### 🔍 SchemaGuard PR Impact Report`,
      `- 🚨 **Breaking:** ${summary.breaking} | ⚠️ **Warnings:** ${summary.warning} | ✅ **Safe:** ${summary.safe}`,
      ``,
      ...nodes.map((n) => `- **[${n.data.status.toUpperCase()}] \`${n.id}\`**: ${n.data.message}`),
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <header style={{ height: 58, backgroundColor: '#ffffff', borderBottom: '1px solid #e4e7ec', padding: '0 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexShrink: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 8, border: '1px solid #e4e7ec', backgroundColor: '#ffffff', color: '#374151', cursor: 'pointer' }}>
          {sidebarOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: 'linear-gradient(135deg, #111827 0%, #374151 100%)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <GitPullRequest size={15} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontWeight: 700, fontSize: 14.5, color: '#111827' }}>SchemaGuard</span>
              <span style={{ fontSize: 11, fontWeight: 600, padding: '1px 7px', borderRadius: 99, backgroundColor: summary.breaking > 0 ? '#fef2f2' : '#f0fdf4', color: summary.breaking > 0 ? '#b91c1c' : '#15803d', border: `1px solid ${summary.breaking > 0 ? '#fecaca' : '#bbf7d0'}` }}>
                {summary.breaking > 0 ? 'Changes Requested' : 'Checks Passed'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#6b7280', marginTop: 1 }}>
              <GitBranch size={11} />
              <code style={{ backgroundColor: '#f3f4f6', padding: '0 4px', borderRadius: 3 }}>main</code>
              <span>←</span>
              <code style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '0 4px', borderRadius: 3 }}>
                {activePreset === 'breaking' ? 'feat/phone-migration' : 'feat/product-reviews'}
              </code>
            </div>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button onClick={() => onSelectPreset('breaking')} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderRadius: 8, border: activePreset === 'breaking' ? '1.5px solid #ef4444' : '1px solid #e5e7eb', backgroundColor: activePreset === 'breaking' ? '#fef2f2' : '#ffffff', cursor: 'pointer', textAlign: 'left' }}>
          <span style={{ width: 8, height: 8, borderRadius: 99, backgroundColor: '#ef4444' }} />
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#111827' }}> Drop legacy phone col</div>
            <div style={{ fontSize: 10.5, color: '#6b7280' }}>2 breaking • 1 rename</div>
          </div>
        </button>

        <button onClick={() => onSelectPreset('safe')} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderRadius: 8, border: activePreset === 'safe' ? '1.5px solid #22c55e' : '1px solid #e5e7eb', backgroundColor: activePreset === 'safe' ? '#f0fdf4' : '#ffffff', cursor: 'pointer', textAlign: 'left' }}>
          <span style={{ width: 8, height: 8, borderRadius: 99, backgroundColor: '#22c55e' }} />
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#111827' }}> Add reviews & filter</div>
            <div style={{ fontSize: 10.5, color: '#6b7280' }}>0 breaking • 3 safe</div>
          </div>
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', backgroundColor: '#f3f4f6', padding: 3, borderRadius: 8, border: '1px solid #e5e7eb' }}>
          <button onClick={() => setViewMode('graph')} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', backgroundColor: viewMode === 'graph' ? '#ffffff' : 'transparent', color: viewMode === 'graph' ? '#111827' : '#6b7280' }}>
            <Network size={13} /> Graph
          </button>
          <button onClick={() => setViewMode('table')} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', backgroundColor: viewMode === 'table' ? '#ffffff' : 'transparent', color: viewMode === 'table' ? '#111827' : '#6b7280' }}>
            <FileDiff size={13} /> Diff Matrix
          </button>
        </div>

        <button onClick={handleCopyMarkdown} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 11px', backgroundColor: '#ffffff', color: '#374151', border: '1px solid #d1d5db', borderRadius: 7, fontWeight: 600, fontSize: 12, cursor: 'pointer' }}>
          {copied ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
          {copied ? 'Copied PR Report' : 'Copy PR Comment'}
        </button>

        <button onClick={onRunDiff} disabled={loading} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', backgroundColor: '#2563eb', color: '#ffffff', border: 'none', borderRadius: 7, fontWeight: 600, fontSize: 12.5, cursor: 'pointer' }}>
          <Play size={13} fill="#ffffff" />
          {loading ? 'Analyzing...' : 'Run Check'}
        </button>
      </div>
    </header>
  );
}

