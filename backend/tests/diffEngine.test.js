import { describe, it, expect } from 'vitest';
import { parseSqlSchema } from '../src/engine/sqlParser.js';
import { parseOpenApiSpec } from '../src/engine/apiParser.js';
import { compareSchemas } from '../src/engine/diffEngine.js';

describe('Unified API & SQL Schema Diff Engine', () => {
  it('flags added columns as safe', () => {
    const oldSql = 'CREATE TABLE users (id INT);';
    const newSql = 'CREATE TABLE users (id INT, email VARCHAR(255));';
    const result = compareSchemas(parseSqlSchema(oldSql), parseSqlSchema(newSql));

    expect(result.summary.safe).toBe(1);
    expect(result.summary.breaking).toBe(0);
  });

  it('flags dropped columns as breaking', () => {
    const oldSql = 'CREATE TABLE users (id INT, phone VARCHAR(20));';
    const newSql = 'CREATE TABLE users (id INT);';
    const result = compareSchemas(parseSqlSchema(oldSql), parseSqlSchema(newSql));

    expect(result.summary.breaking).toBe(1);
    expect(result.nodes[0].status).toBe('breaking');
  });

  it('flags data type changes as breaking', () => {
    const oldSql = 'CREATE TABLE users (id INT);';
    const newSql = 'CREATE TABLE users (id BIGINT);';
    const result = compareSchemas(parseSqlSchema(oldSql), parseSqlSchema(newSql));

    expect(result.summary.breaking).toBe(1);
    expect(result.nodes[0].columns[0].status).toBe('type_changed');
  });

  it('detects probable column renames as warnings instead of deletions', () => {
    const oldSql = 'CREATE TABLE users (id INT, phone VARCHAR(20));';
    const newSql = 'CREATE TABLE users (id INT, phone_number VARCHAR(20));';
    const result = compareSchemas(parseSqlSchema(oldSql), parseSqlSchema(newSql));

    expect(result.summary.warning).toBe(1);
    expect(result.summary.breaking).toBe(0);
  });

  it('filters out unchanged tables to prevent graph clutter', () => {
    const oldSql = 'CREATE TABLE users (id INT); CREATE TABLE logs (id INT);';
    const newSql = 'CREATE TABLE users (id INT, name TEXT); CREATE TABLE logs (id INT);';
    const result = compareSchemas(parseSqlSchema(oldSql), parseSqlSchema(newSql));

    expect(result.nodes.length).toBe(1);
    expect(result.nodes[0].id).toBe('users');
  });

  it('parses OpenAPI specs and links endpoints to database tables via x-maps-to', () => {
    const yamlSpec = `
paths:
  /users:
    post:
      x-maps-to: users
      requestBody:
        content:
          application/json:
            schema:
              properties:
                email:
                  type: string
`;
    const parsed = parseOpenApiSpec(yamlSpec);
    expect(parsed.tables['POST /users']).toBeDefined();
    expect(parsed.relations[0]).toEqual({
      id: 'POST /users->users',
      source: 'POST /users',
      target: 'users',
      label: 'API -> DB',
    });
  });
});
