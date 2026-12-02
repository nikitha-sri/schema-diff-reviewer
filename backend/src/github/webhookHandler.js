import crypto from 'crypto';
import { Octokit } from '@octokit/rest';
import { parseSqlSchema } from '../engine/sqlParser.js';
import { compareSchemas } from '../engine/diffEngine.js';

function verifySignature(req, secret) {
  const signature = req.headers['x-hub-signature-256'];
  if (!signature || !secret) return false;

  const hmac = crypto.createHmac('sha256', secret);
  const digest = 'sha256=' + hmac.update(JSON.stringify(req.body)).digest('hex');

  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest));
}

async function fetchFileFromBranch(octokit, owner, repo, path, ref) {
  try {
    const { data } = await octokit.repos.getContent({ owner, repo, path, ref });
    return Buffer.from(data.content, 'base64').toString('utf-8');
  } catch {
    return '';
  }
}

export async function handleGitHubWebhook(req, res) {
  const event = req.headers['x-github-event'];
  if (event !== 'pull_request') {
    return res.status(200).json({ ignored: true, reason: 'Not a pull_request event' });
  }

  // Verify security signature if WEBHOOK_SECRET is configured
  if (process.env.WEBHOOK_SECRET && !verifySignature(req, process.env.WEBHOOK_SECRET)) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  const { action, pull_request: pr, repository } = req.body;
  if (!['opened', 'synchronize'].includes(action)) {
    return res.status(200).json({ ignored: true, reason: `Action ${action} skipped` });
  }

  // Reply 202 Accepted immediately so GitHub's 10-second timeout never triggers!
  res.status(202).json({ accepted: true, prNumber: pr.number });

  // Run diff analysis in the background
  try {
    const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
    const owner = repository.owner.login;
    const repo = repository.name;

    const oldSql = await fetchFileFromBranch(octokit, owner, repo, 'schema.sql', pr.base.sha);
    const newSql = await fetchFileFromBranch(octokit, owner, repo, 'schema.sql', pr.head.sha);

    if (!oldSql && !newSql) return;

    const diff = compareSchemas(parseSqlSchema(oldSql), parseSqlSchema(newSql));
    const marker = '<!-- SCHEMA-DIFF-BOT -->';
    const body = `${marker}
### 🔍 Visual Schema Diff Report
- ✅ **Safe Changes:** ${diff.summary.safe}
- ⚠️ **Warnings (Renames):** ${diff.summary.warning}
- 🚨 **Breaking Changes:** ${diff.summary.breaking}

*Inspect the interactive node graph in your Schema Diff Reviewer dashboard.*`;

    // Idempotency: Update existing bot comment instead of spamming duplicates!
    const { data: comments } = await octokit.issues.listComments({
      owner,
      repo,
      issue_number: pr.number,
    });
    const existing = comments.find((c) => c.body?.includes(marker));

    if (existing) {
      await octokit.issues.updateComment({ owner, repo, comment_id: existing.id, body });
    } else {
      await octokit.issues.createComment({ owner, repo, issue_number: pr.number, body });
    }
  } catch (err) {
    console.error('Background PR analysis failed:', err.message);
  }
}
