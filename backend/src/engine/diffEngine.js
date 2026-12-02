function isSimilarName(nameA, nameB) {
  const a = nameA.toLowerCase();
  const b = nameB.toLowerCase();
  return a.includes(b) || b.includes(a);
}

export function compareSchemas(oldSchema, newSchema) {
  const oldTables = oldSchema.tables;
  const newTables = newSchema.tables;
  const diffNodes = [];
  const summary = { safe: 0, warning: 0, breaking: 0 };
  const allTableNames = new Set([
    ...Object.keys(oldTables),
    ...Object.keys(newTables),
  ]);

  for (const tableName of allTableNames) {
    const oldTable = oldTables[tableName];
    const newTable = newTables[tableName];

    if (!oldTable && newTable) {
      summary.safe++;
      const cols = Object.entries(newTable.columns).map(([name, info]) => ({
        name,
        type: info.type,
        status: 'added',
      }));
      diffNodes.push({
        id: tableName,
        status: 'safe',
        message: `New table "${tableName}" added`,
        columns: cols,
      });
      continue;
    }

    if (oldTable && !newTable) {
      summary.breaking++;
      const cols = Object.entries(oldTable.columns).map(([name, info]) => ({
        name,
        type: info.type,
        status: 'removed',
      }));
      diffNodes.push({
        id: tableName,
        status: 'breaking',
        message: `BREAKING: Table "${tableName}" was dropped`,
        columns: cols,
      });
      continue;
    }

    const oldCols = oldTable.columns;
    const newCols = newTable.columns;
    const removedNames = Object.keys(oldCols).filter((col) => !newCols[col]);
    const addedNames = Object.keys(newCols).filter((col) => !oldCols[col]);

    const columnDiffs = [];
    let tableStatus = 'unchanged';

    for (const [colName, oldInfo] of Object.entries(oldCols)) {
      if (!newCols[colName]) {
        const possibleRename = addedNames.find((newName) =>
          isSimilarName(colName, newName)
        );
        if (possibleRename) {
          summary.warning++;
          if (tableStatus !== 'breaking') tableStatus = 'warning';
          columnDiffs.push({
            name: `${colName} -> ${possibleRename}`,
            type: oldInfo.type,
            status: 'renamed',
          });
        } else {
          summary.breaking++;
          tableStatus = 'breaking';
          columnDiffs.push({
            name: colName,
            type: oldInfo.type,
            status: 'removed',
          });
        }
      } else if (oldInfo.type !== newCols[colName].type) {
        summary.breaking++;
        tableStatus = 'breaking';
        columnDiffs.push({
          name: colName,
          type: `${oldInfo.type} -> ${newCols[colName].type}`,
          status: 'type_changed',
        });
      } else {
        columnDiffs.push({
          name: colName,
          type: oldInfo.type,
          status: 'unchanged',
        });
      }
    }

    for (const colName of addedNames) {
      const wasRenamed = removedNames.some((oldName) =>
        isSimilarName(oldName, colName)
      );
      if (!wasRenamed) {
        summary.safe++;
        if (tableStatus === 'unchanged') tableStatus = 'safe';
        columnDiffs.push({
          name: colName,
          type: newCols[colName].type,
          status: 'added',
        });
      }
    }

    if (tableStatus !== 'unchanged') {
      diffNodes.push({
        id: tableName,
        status: tableStatus,
        message: `Table "${tableName}" has ${tableStatus} changes`,
        columns: columnDiffs,
      });
    }
  }

  // Keep arrows only between visible diff nodes
  const visibleIds = new Set(diffNodes.map((n) => n.id));
  const edges = newSchema.relations.filter(
    (rel) => visibleIds.has(rel.source) && visibleIds.has(rel.target)
  );

  return { summary, nodes: diffNodes, edges };
}


