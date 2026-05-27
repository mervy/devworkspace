import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';

const execFileAsync = promisify(execFile);

export async function getGitInfo(dirPath) {
  try {
    await fs.access(path.join(dirPath, '.git'));
  } catch {
    return { hasGit: false };
  }

  try {
    const [logResult, branchResult, firstLogResult] = await Promise.all([
      execFileAsync('git', ['log', '-1', '--format=%aI|%s|%an'], { cwd: dirPath }),
      execFileAsync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: dirPath }),
      execFileAsync('git', ['log', '--reverse', '--format=%aI'], { cwd: dirPath }),
    ]);

    const raw = logResult.stdout.trim();
    const firstPipe = raw.indexOf('|');
    const secondPipe = raw.indexOf('|', firstPipe + 1);
    const dateStr = raw.slice(0, firstPipe);
    const message = raw.slice(firstPipe + 1, secondPipe);
    const author = raw.slice(secondPipe + 1);

    const firstCommitDateStr = firstLogResult.stdout.trim().split('\n')[0] || '';
    const firstCommitDate = firstCommitDateStr ? new Date(firstCommitDateStr) : null;

    return {
      hasGit: true,
      branch: branchResult.stdout.trim(),
      lastCommitDate: dateStr ? new Date(dateStr) : null,
      lastCommitMessage: message || '',
      lastCommitAuthor: author || '',
      // guard contra epoch 0 (repo vazio ou data corrompida)
      firstCommitDate: firstCommitDate && firstCommitDate.getTime() > 0 ? firstCommitDate : null,
    };
  } catch {
    return { hasGit: true };
  }
}
