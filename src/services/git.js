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
    const [logResult, branchResult] = await Promise.all([
      execFileAsync('git', ['log', '-1', '--format=%aI|%s|%an'], { cwd: dirPath }),
      execFileAsync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: dirPath }),
    ]);

    const raw = logResult.stdout.trim();
    const firstPipe = raw.indexOf('|');
    const secondPipe = raw.indexOf('|', firstPipe + 1);
    const dateStr = raw.slice(0, firstPipe);
    const message = raw.slice(firstPipe + 1, secondPipe);
    const author = raw.slice(secondPipe + 1);

    return {
      hasGit: true,
      branch: branchResult.stdout.trim(),
      lastCommitDate: dateStr ? new Date(dateStr) : null,
      lastCommitMessage: message || '',
      lastCommitAuthor: author || '',
    };
  } catch {
    return { hasGit: true };
  }
}
