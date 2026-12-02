import { Handle, Position } from 'reactflow';

const STATUS_META = {
  safe: { accent: '#1a7f37', headerBg: '#dafbe1', badgeText: '#1a7f37', label: 'SAFE' },
  warning: { accent: '#9a6700', headerBg: '#fff8c5', badgeText: '#9a6700', label: 'WARN' },
  breaking: { accent: '#cf222e', headerBg: '#ffebe9', badgeText: '#cf222e', label: 'BREAK' },
};

const ROW_META = {
  added: { gutter: '+', color: '#1a7f37', bg: '#dafbe1' },
  renamed: { gutter: '~', color: '#9a6700', bg: '#fff8c5' },
  removed: { gutter: '-', color: '#cf222e', bg: '#ffebe9' },
  type_changed: { gutter: '!', color: '#cf222e', bg: '#ffebe9' },
  unchanged: { gutter: ' ', color: '#57606a', bg: '#ffffff' },
};

export default function TableNode({ data, selected }) {
  const meta = STATUS_META[data.status] || STATUS_META.safe;
  const isApi = data.id.includes(' /');

  return (
    <div
      style={{
        width: 280,
        borderRadius: 4,
        backgroundColor: '#ffffff',
        border: selected ? '2px solid #0969da' : `1px solid #d0d7de`,
        borderTop: `3px solid ${meta.accent}`,
        boxShadow: '0 1px 3px rgba(31, 35, 40, 0.08)',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        overflow: 'hidden',
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{ width: 7, height: 7, backgroundColor: '#ffffff', border: `2px solid ${meta.accent}` }}
      />

      <div
        style={{
          backgroundColor: '#f6f8fa',
          borderBottom: '1px solid #d0d7de',
          padding: '7px 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              padding: '1px 4px',
              borderRadius: 3,
              backgroundColor: isApi ? '#ddf4ff' : '#fbefff',
              color: isApi ? '#0969da' : '#8250df',
              border: `1px solid ${isApi ? '#54aeff66' : '#d8b9ff66'}`,
            }}
          >
            {isApi ? 'API' : 'TBL'}
          </span>
          <span style={{ fontWeight: 700, fontSize: 12.5, color: '#1f2328', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {data.id}
          </span>
        </div>

        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            padding: '1px 5px',
            borderRadius: 3,
            backgroundColor: meta.headerBg,
            color: meta.badgeText,
          }}
        >
          {meta.label}
        </span>
      </div>

      <div>
        {data.columns.map((col, idx) => {
          const row = ROW_META[col.status] || ROW_META.unchanged;
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '4px 10px',
                fontSize: 11.5,
                backgroundColor: row.bg,
                color: row.color,
                borderBottom: idx === data.columns.length - 1 ? 'none' : '1px solid #f0f2f4',
              }}
            >
              <span>
                <strong style={{ marginRight: 6 }}>{row.gutter}</strong>
                {col.name}
              </span>
              <span style={{ fontSize: 11, color: '#656d76' }}>{col.type}</span>
            </div>
          );
        })}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        style={{ width: 7, height: 7, backgroundColor: '#ffffff', border: `2px solid ${meta.accent}` }}
      />
    </div>
  );
}
