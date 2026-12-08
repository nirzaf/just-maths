import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import { realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, relative } from 'node:path';
import {
  makeCatalogue,
  type ContentInput,
  type LearningContentRepository,
} from './catalogue';
import { ContentValidationError } from './validation';

/** Filesystem adapter for validation/build tooling only. Keep out of browser imports. */
export function fileLearningRepository(
  contentDir: string,
  publicDir: string,
): LearningContentRepository {
  return {
    async load() {
      const publicRoot = await realpath(publicDir);
      const entries = (await readdir(contentDir, { withFileTypes: true }))
        .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
        .sort((a, b) => a.name.localeCompare(b.name, 'en-GB'));
      const docs: ContentInput[] = [];
      for (const entry of entries) {
        const file = join(contentDir, entry.name);
        const raw = await readFile(file, 'utf8');
        try {
          docs.push({ file, value: JSON.parse(raw) });
        } catch {
          throw new ContentValidationError(
            file,
            '$',
            'invalid JSON; check syntax and trailing commas',
          );
        }
      }
      if (!(await stat(publicRoot)).isDirectory()) {
        throw new ContentValidationError(
          publicDir,
          '$',
          'public media root must be a directory',
        );
      }
      return makeCatalogue(docs, {
        mediaExists(asset) {
          try {
            const path = realpathSync(join(publicRoot, asset.slice(1)));
            const fromRoot = relative(publicRoot, path);
            return (
              !isAbsolute(fromRoot) &&
              !/^\.\.(?:[/\\]|$)/.test(fromRoot) &&
              statSync(path).isFile()
            );
          } catch {
            return false;
          }
        },
      });
    },
  };
}
