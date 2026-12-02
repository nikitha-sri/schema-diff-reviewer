import { parseSqlSchema } from './src/engine/sqlParser.js';
import { compareSchemas } from './src/engine/diffEngine.js';

const oldSql = `
  CREATE TABLE users (
    id INT,
    email VARCHAR(255),
    phone VARCHAR(20),
    age INT
  );
  CREATE TABLE logs (
    id INT
  );
`;

const newSql = `
  CREATE TABLE users (
    id BIGINT,
    email VARCHAR(255),
    phone_number VARCHAR(20),
    created_at TIMESTAMP
  );
  CREATE TABLE logs (
    id INT
  );
`;

const oldTables = parseSqlSchema(oldSql);
const newTables = parseSqlSchema(newSql);
const diffReport = compareSchemas(oldTables, newTables);

console.log(JSON.stringify(diffReport, null, 2));

