import { useState, useEffect } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  MarkerType,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
} from 'reactflow';

import 'reactflow/dist/style.css';
import { ShieldAlert, AlertTriangle, CheckCircle2, X, ArrowRight, Layers } from 'lucide-react';
import TableNode from './components/TableNode.jsx';
import CodeSidebar from './components/CodeSidebar.jsx';
import TopBar from './components/TopBar.jsx';
import { getLayoutedElements } from './utils/layout.js';

const nodeTypes = { tableNode: TableNode };

const BREAKING_PR = {
  oldSql: `CREATE TABLE users (\n  id INT,\n  email VARCHAR(255),\n  phone VARCHAR(20),\n  age INT\n);\nCREATE TABLE orders (\n  id INT,\n  user_id INT,\n  FOREIGN KEY (user_id) REFERENCES users(id)\n);`,
  newSql: `CREATE TABLE users (\n  id BIGINT,\n  email VARCHAR(255),\n  phone_number VARCHAR(20),\n  created_at TIMESTAMP\n);\nCREATE TABLE orders (\n  id INT,\n  user_id INT,\n  total_price DECIMAL,\n  FOREIGN KEY (user_id) REFERENCES users(id)\n);`,
  oldApi: `paths:\n  /users:\n    post:\n      x-maps-to: users\n      requestBody:\n        content:\n          application/json:\n            schema:\n              properties:\n                email:\n                  type: string\n                phone:\n                  type: string`,
  newApi: `paths:\n  /users:\n    post:\n      x-maps-to: users\n      requestBody:\n        content:\n          application/json:\n            schema:\n              properties:\n                email:\n                  type: string\n                phone_number:\n                  type: string`,
};

const SAFE_PR = {
  oldSql: `CREATE TABLE products (\n  id INT,\n  title VARCHAR(100)\n);`,
  newSql: `CREATE TABLE products (\n  id INT,\n  title VARCHAR(100),\n  description TEXT\n);\nCREATE TABLE reviews (\n  id INT,\n  product_id INT,\n  rating INT,\n  FOREIGN KEY (product_id) REFERENCES products(id)\n);`,
  oldApi: `paths:\n  /products:\n    get:\n      x-maps-to: products`,
  newApi: `paths:\n  /products:\n    get:\n      x-maps-to: products\n      parameters:\n        - name: category\n          in: query\n          schema:\n            type: string`,
};

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('sql');
  const [viewMode, setViewMode] = useState('graph');
  const [riskFilter, setRiskFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [activePreset, setActivePreset] = useState('breaking');
  const [oldSql, setOldSql] = useState(BREAKING_PR.oldSql);
  const [newSql, setNewSql] = useState(BREAKING_PR.newSql);
  const [oldApi, setOldApi] = useState(BREAKING_PR.oldApi);
  const [newApi, setNewApi] = useState(BREAKING_PR.newApi);
  const [allNodes, setAllNodes] = useState([]);
  const [allEdges, setAllEdges] = useState([]);
  const [summary, setSummary] = useState({ safe: 0, warning: 0, breaking: 0 });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  async function runDiff(oSql = oldSql, nSql = newSql, oApi = oldApi, nApi = newApi) {
    setError('');
    setSelectedNode(null);
    setLoading(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const res = await fetch(`${API_URL}/api/diff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldSql: oSql, newSql: nSql, oldApi: oApi, newApi: nApi }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to parse schema');
        return;
      }
      const flowNodes = data.nodes.map((n) => ({
        id: n.id,
        type: 'tableNode',
        data: n,
        position: { x: 0, y: 0 },
      }));
      const flowEdges = data.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: true,
        style: { stroke: '#64748b', strokeWidth: 1.75 },
        labelStyle: { fill: '#1f2937', fontWeight: 700, fontSize: 10.5 },
        labelBgStyle: { fill: '#ffffff', fillOpacity: 0.95 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
      }));
      const layouted = getLayoutedElements(flowNodes, flowEdges);
      setAllNodes(layouted.nodes);
      setAllEdges(layouted.edges);
      setSummary(data.summary);
      setRiskFilter('all');
    } catch {
      setError('Backend offline — start "node index.js" on port 5000.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runDiff(BREAKING_PR.oldSql, BREAKING_PR.newSql, BREAKING_PR.oldApi, BREAKING_PR.newApi);
  }, []);

  function handleSelectPreset(type) {
    const sample = type === 'breaking' ? BREAKING_PR : SAFE_PR;
    setActivePreset(type);
    setOldSql(sample.oldSql);
    setNewSql(sample.newSql);
    setOldApi(sample.oldApi);
    setNewApi(sample.newApi);
    runDiff(sample.oldSql, sample.newSql, sample.oldApi, sample.newApi);
  }
    function onNodesChange(changes) {
    setAllNodes((nds) => applyNodeChanges(changes, nds));
  }

  function onEdgesChange(changes) {
    setAllEdges((eds) => applyEdgeChanges(changes, eds));
  }

  function onConnect(connection) {
    const newEdge = {
      ...connection,
      id: `${connection.source}->${connection.target}-${Date.now()}`,
      label: 'CUSTOM',
      animated: true,
      style: { stroke: '#2563eb', strokeWidth: 1.75 },
      labelStyle: { fill: '#1d4ed8', fontWeight: 700, fontSize: 10.5 },
      labelBgStyle: { fill: '#ffffff', fillOpacity: 0.95 },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#2563eb' },
    };
    setAllEdges((eds) => addEdge(newEdge, eds));
  }


    const visibleNodes = allNodes.filter((n) => {
    const matchesRisk = riskFilter === 'all' || n.data.status === riskFilter;
    const matchesSearch = n.id.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesRisk && matchesSearch;
  });

  const visibleIds = new Set(visibleNodes.map((n) => n.id));
  const visibleEdges = allEdges.filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#f6f7f9' }}>
      <TopBar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} activePreset={activePreset} onSelectPreset={handleSelectPreset} viewMode={viewMode} setViewMode={setViewMode} onRunDiff={() => runDiff()} loading={loading} summary={summary} nodes={allNodes} />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {sidebarOpen && (
          <CodeSidebar activeTab={activeTab} setActiveTab={setActiveTab} oldSql={oldSql} setOldSql={setOldSql} newSql={newSql} setNewSql={setNewSql} oldApi={oldApi} setOldApi={setOldApi} newApi={newApi} setNewApi={setNewApi} error={error} />
        )}

        <main style={{ flex: 1, position: 'relative', overflowY: 'auto' }}>
          <div style={{ position: 'absolute', top: 14, left: 14, zIndex: 5, display: 'flex', gap: 6, backgroundColor: '#ffffff', border: '1px solid #e4e7ec', padding: 5, borderRadius: 9, boxShadow: '0 2px 8px rgba(16,24,40,0.06)' }}>
            <button onClick={() => setRiskFilter('all')} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', backgroundColor: riskFilter === 'all' ? '#111827' : 'transparent', color: riskFilter === 'all' ? '#ffffff' : '#4b5563' }}>
              <Layers size={13} /> All ({allNodes.length})
            </button>
            <button onClick={() => setRiskFilter('breaking')} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', backgroundColor: riskFilter === 'breaking' ? '#fee2e2' : 'transparent', color: '#b91c1c' }}>
              <ShieldAlert size={13} /> Breaking ({summary.breaking})
            </button>
            <button onClick={() => setRiskFilter('warning')} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', backgroundColor: riskFilter === 'warning' ? '#fef3c7' : 'transparent', color: '#b45309' }}>
              <AlertTriangle size={13} /> Warnings ({summary.warning})
            </button>
            <button onClick={() => setRiskFilter('safe')} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', backgroundColor: riskFilter === 'safe' ? '#dcfce7' : 'transparent', color: '#15803d' }}>
              <CheckCircle2 size={13} /> Safe ({summary.safe})
                        <input
              type="text"
              placeholder="Filter table or route..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                marginLeft: 6,
                padding: '4px 8px',
                fontSize: 12,
                border: '1px solid #d0d7de',
                borderRadius: 4,
                outline: 'none',
                width: 165,
              }}
            />

            <button
              onClick={() => {
                const layouted = getLayoutedElements(allNodes, allEdges);
                setAllNodes(layouted.nodes);
              }}
              style={{
                padding: '4px 9px',
                fontSize: 11.5,
                fontWeight: 600,
                border: '1px solid #d0d7de',
                borderRadius: 4,
                backgroundColor: '#f6f8fa',
                color: '#1f2328',
                cursor: 'pointer',
              }}
            >
              Auto-Arrange
            </button>

            </button>
          </div>

          {viewMode === 'graph' ? (
            <ReactFlow nodes={visibleNodes} edges={visibleEdges} nodeTypes={nodeTypes}  onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect} onNodeClick={(_, node) => setSelectedNode(node.data)} onPaneClick={() => setSelectedNode(null)} fitView>
              <Background color="#d0d5dd" gap={20} size={1.2} />
              <Controls />
              
            </ReactFlow>
            
            
          ) : (
            <div style={{ padding: '64px 24px 24px 24px', maxWidth: 880, margin: '0 auto' }}>
              {visibleNodes.map((node) => (
                <div key={node.id} style={{ backgroundColor: '#ffffff', border: '1px solid #e4e7ec', borderRadius: 10, marginBottom: 16, overflow: 'hidden' }}>
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 14 }}>{node.id}</strong>
                    <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', padding: '2px 8px', borderRadius: 99, backgroundColor: node.data.status === 'breaking' ? '#fee2e2' : node.data.status === 'warning' ? '#fef3c7' : '#dcfce7', color: node.data.status === 'breaking' ? '#b91c1c' : node.data.status === 'warning' ? '#b45309' : '#15803d' }}>{node.data.status}</span>
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <tbody>
                      {node.data.columns.map((col, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f8fafc', backgroundColor: col.status === 'removed' || col.status === 'type_changed' ? '#fef2f2' : col.status === 'renamed' ? '#fffbeb' : col.status === 'added' ? '#f0fdf4' : '#ffffff' }}>
                          <td style={{ padding: '8px 16px', fontFamily: 'monospace', fontWeight: 600 }}>{col.name}</td>
                          <td style={{ padding: '8px 16px', fontFamily: 'monospace', color: '#4b5563' }}>{col.type}</td>
                          <td style={{ padding: '8px 16px', textAlign: 'right', fontWeight: 700, fontSize: 11, textTransform: 'uppercase' }}>{col.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}
        </main>

        {selectedNode && (
          <aside style={{ width: 330, backgroundColor: '#ffffff', borderLeft: '1px solid #e4e7ec', padding: 18, overflowY: 'auto', flexShrink: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#6b7280' }}>Node Impact Inspector</span>
              <button onClick={() => setSelectedNode(null)} style={{ border: '1px solid #e5e7eb', backgroundColor: '#ffffff', borderRadius: 6, width: 26, height: 26, cursor: 'pointer' }}>
                <X size={14} />
              </button>
            </div>
            <h3 style={{ margin: '0 0 6px 0', fontSize: 16 }}>{selectedNode.id}</h3>
            <p style={{ margin: '0 0 16px 0', fontSize: 13, color: '#4b5563' }}>{selectedNode.message}</p>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#374151', marginBottom: 8 }}>DETECTED FIELD CHANGES</div>
            {selectedNode.columns.filter((c) => c.status !== 'unchanged').map((c, i) => (
              <div key={i} style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #e5e7eb', backgroundColor: '#f9fafb', marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <code style={{ fontSize: 12.5, fontWeight: 700 }}>{c.name}</code>
                  <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', padding: '2px 6px', borderRadius: 4, backgroundColor: c.status === 'added' ? '#dcfce7' : c.status === 'renamed' ? '#fef3c7' : '#fee2e2', color: c.status === 'added' ? '#15803d' : c.status === 'renamed' ? '#b45309' : '#b91c1c' }}>{c.status.replace('_', ' ')}</span>
                </div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>Type: <code>{c.type}</code></div>
              </div>
            ))}
            {allEdges.filter((e) => e.source === selectedNode.id || e.target === selectedNode.id).map((edge) => (
              <div key={edge.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 7, border: '1px solid #e5e7eb', fontSize: 12, marginTop: 6 }}>
                <span>{edge.source}</span>
                <ArrowRight size={13} color="#9ca3af" />
                <span>{edge.target}</span>
              </div>
            ))}
          </aside>
        )}
      </div>
    </div>
  );
}


