import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const build = Array.isArray(data) ? data[0] : data;
if (!build) process.exit(0);
if (build.error) console.error(build.error.errorCode, build.error.message);

const diagnostic = /(?:^|\s)(?:e: |error: |Execution failed for task|Could not resolve|What went wrong|Manifest merger failed|FAILURE: Build failed)/i;
for (const source of build.logFiles ?? []) {
  const url = new URL(source);
  if (url.protocol !== 'https:') continue;
  try {
    const result = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!result.ok) continue;
    const lines = (await result.text()).split('\n').flatMap((line) => {
      try {
        const entry = JSON.parse(line);
        return String(entry.msg ?? entry.message ?? '').split('\n');
      } catch {
        return [line];
      }
    });
    const selected = new Set();
    lines.forEach((line, index) => {
      if (!diagnostic.test(line)) return;
      const context = /What went wrong|FAILURE: Build failed/i.test(line) ? 10 : 0;
      for (let next = index; next <= index + context && next < lines.length; next++) selected.add(next);
    });
    for (const index of [...selected].slice(-45)) {
      const line = lines[index];
      if (/(?:api[_ -]?key|secret|bearer|password|token)\s*[=:]/i.test(line)) continue;
      console.error(line.replace(/https?:\/\/[^\s'"]+/g, '[URL]').slice(0, 900));
    }
  } catch {
    // The EAS build page remains available from the build step.
  }
}
