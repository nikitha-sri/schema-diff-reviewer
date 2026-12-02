import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { parseSqlSchema } from './src/engine/sqlParser.js';
import { parseOpenApiSpec } from './src/engine/apiParser.js';
import { compareSchemas } from './src/engine/diffEngine.js';
import { handleGitHubWebhook } from './src/github/webhookHandler.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Schema & API Diff Engine is running!' });
});

app.post('/api/diff', (req, res) => {
  try {
    const { oldSql = '', newSql = '', oldApi = '', newApi = '' } = req.body;

    if (!oldSql && !newSql && !oldApi && !newApi) {
      return res.status(400).json({ error: 'Provide SQL or OpenAPI specs to compare.' });
    }

    const oldSqlData = oldSql.trim() ? parseSqlSchema(oldSql) : { tables: {}, relations: [] };
    const newSqlData = newSql.trim() ? parseSqlSchema(newSql) : { tables: {}, relations: [] };

    const oldApiData = oldApi.trim() ? parseOpenApiSpec(oldApi) : { tables: {}, relations: [] };
    const newApiData = newApi.trim() ? parseOpenApiSpec(newApi) : { tables: {}, relations: [] };

    const mergedOld = {
      tables: { ...oldSqlData.tables, ...oldApiData.tables },
      relations: [...oldSqlData.relations, ...oldApiData.relations],
    };

    const mergedNew = {
      tables: { ...newSqlData.tables, ...newApiData.tables },
      relations: [...newSqlData.relations, ...newApiData.relations],
    };

    const diffResult = compareSchemas(mergedOld, mergedNew);
    res.json(diffResult);
  } catch (error) {
    res.status(400).json({ error: `Parse Error: ${error.message}` });
  }
});

app.post('/api/webhook', handleGitHubWebhook);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});


