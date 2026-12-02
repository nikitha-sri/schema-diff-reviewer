import NodeSqlParser from 'node-sql-parser';

const { Parser } = NodeSqlParser;
const parser = new Parser();

export function parseSqlSchema(sqlText) {
  const ast = parser.astify(sqlText, { database: 'Postgresql' });
  const statements = Array.isArray(ast) ? ast : [ast];
  const tables = {};
  const relations = [];

  for (const stmt of statements) {
    if (stmt.type === 'create' && stmt.keyword === 'table') {
      const tableObj = Array.isArray(stmt.table) ? stmt.table[0] : stmt.table;
      const tableName = tableObj?.table;
      const columns = {};

      for (const def of stmt.create_definitions) {
        if (def.resource === 'column') {
          const rawCol = def.column?.column;
          const colName = typeof rawCol === 'string' ? rawCol : rawCol?.expr?.value;
          const colType = def.definition?.dataType;

          if (colName) {
            columns[colName] = { type: colType };
          }
        }

        if (def.resource === 'constraint' && def.constraint_type === 'FOREIGN KEY') {
          const refTableObj = Array.isArray(def.reference_definition?.table)
            ? def.reference_definition.table[0]
            : def.reference_definition?.table;
          const targetTable = refTableObj?.table;

          if (tableName && targetTable) {
            relations.push({
              id: `${tableName}->${targetTable}`,
              source: tableName,
              target: targetTable,
              label: 'FK',
            });
          }
        }
      }

      if (tableName) {
        tables[tableName] = { name: tableName, columns };
      }
    }
  }

  return { tables, relations };
}

