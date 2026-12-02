export default function CodeSidebar({
  activeTab,
  setActiveTab,
  oldSql,
  setOldSql,
  newSql,
  setNewSql,
  oldApi,
  setOldApi,
  newApi,
  setNewApi,
  error,
}) {
  const editorStyle = {
    width: '100%',
    backgroundColor: '#f9fafb',
    color: '#111827',
    border: '1px solid #d1d5db',
    borderRadius: 8,
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    fontSize: 12,
    lineHeight: 1.5,
    padding: '10px 12px',
    marginTop: 6,
    marginBottom: 14,
    resize: 'vertical',
  };

  return (
    <aside style={{ width: 390, backgroundColor: '#ffffff', borderRight: '1px solid #e4e7ec', display: 'flex', flexDirection: 'column', padding: 16, overflowY: 'auto', flexShrink: 0 }}>
      <div style={{ display: 'flex', backgroundColor: '#f3f4f6', padding: 3, borderRadius: 8, border: '1px solid #e5e7eb', marginBottom: 14 }}>
        <button onClick={() => setActiveTab('sql')} style={{ flex: 1, padding: '6px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, backgroundColor: activeTab === 'sql' ? '#ffffff' : 'transparent', color: activeTab === 'sql' ? '#111827' : '#6b7280' }}>
          SQL Schema (.sql)
        </button>
        <button onClick={() => setActiveTab('api')} style={{ flex: 1, padding: '6px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, backgroundColor: activeTab === 'api' ? '#ffffff' : 'transparent', color: activeTab === 'api' ? '#111827' : '#6b7280' }}>
          OpenAPI Spec (.yaml)
        </button>
      </div>

      {error && (
        <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '9px 11px', borderRadius: 8, fontSize: 12, marginBottom: 12 }}>
          {error}
        </div>
      )}
      {activeTab === 'sql' ? (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <label style={{ fontSize: 11.5, fontWeight: 700, color: '#374151' }}>BASE BRANCH (main)</label>
            <span style={{ fontSize: 11, color: '#9ca3af' }}>PostgreSQL</span>
          </div>
          <textarea rows={7} value={oldSql} onChange={(e) => setOldSql(e.target.value)} style={editorStyle} />

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <label style={{ fontSize: 11.5, fontWeight: 700, color: '#374151' }}>HEAD BRANCH (pull-request)</label>
            <span style={{ fontSize: 11, color: '#2563eb', fontWeight: 600 }}>Modified</span>
          </div>
          <textarea rows={7} value={newSql} onChange={(e) => setNewSql(e.target.value)} style={editorStyle} />
        </>
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <label style={{ fontSize: 11.5, fontWeight: 700, color: '#374151' }}>BASE OPENAPI CONTRACT</label>
            <span style={{ fontSize: 11, color: '#9ca3af' }}>YAML</span>
          </div>
          <textarea rows={7} value={oldApi} onChange={(e) => setOldApi(e.target.value)} style={editorStyle} />

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <label style={{ fontSize: 11.5, fontWeight: 700, color: '#374151' }}>HEAD OPENAPI CONTRACT</label>
            <span style={{ fontSize: 11, color: '#2563eb', fontWeight: 600 }}>Modified</span>
          </div>
          <textarea rows={7} value={newApi} onChange={(e) => setNewApi(e.target.value)} style={editorStyle} />
        </>
      )}

      <div style={{ marginTop: 'auto', padding: '10px 12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 11.5, color: '#64748b' }}>
        Tip: Use <code style={{ color: '#111827', fontWeight: 600 }}>x-maps-to: table_name</code> in OpenAPI routes to link APIs to DB tables.
      </div>
    </aside>
  );
}
