import fs from 'fs-extra';
import path from 'path';

export async function writeJson<T>(
  outputDir: string,
  filename: string,
  data: T[]
): Promise<string> {
  const jsonDir = path.join(outputDir, 'json');
  await fs.ensureDir(jsonDir);

  const filePath = path.join(jsonDir, `${filename}.json`);
  await fs.writeJson(filePath, data, { spaces: 2 });

  return filePath;
}

export async function writeManifest<T extends object>(
  outputDir: string,
  manifest: T
): Promise<string> {
  const filePath = path.join(outputDir, 'manifest.json');
  await fs.writeJson(filePath, manifest, { spaces: 2 });
  return filePath;
}
