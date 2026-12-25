import { copyFileSync, existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const sourceFile = fileURLToPath(import.meta.url);
const RUNTIME_JSON_FILES = new Set(['package.json', 'package-lock.json']);
const DEV_ONLY_FILES = new Set(['eslint.config.js']);

/** Top-level files the Lambda needs at runtime: package manifests and source modules. */
export function runtimeFiles(fileNames) {
    return fileNames
        .filter((name) => RUNTIME_JSON_FILES.has(name) || (name.endsWith('.js') && !DEV_ONLY_FILES.has(name)))
        .sort();
}

function run(command, args, cwd) {
    const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} exited with status ${result.status}`);
}

/** Build a Lambda zip with production dependencies only, leaving the local node_modules untouched. */
export function buildLambdaZip(lambdaDirectory, zipFile) {
    const stagingDirectory = mkdtempSync(join(tmpdir(), 'parliament-watch-lambda-'));
    try {
        const files = runtimeFiles(readdirSync(lambdaDirectory, { withFileTypes: true })
            .filter((entry) => entry.isFile())
            .map((entry) => entry.name));
        for (const file of files) copyFileSync(join(lambdaDirectory, file), join(stagingDirectory, file));

        // Install with the project's npm settings (e.g. legacy-peer-deps), but keep them out of the zip.
        const npmrc = join(lambdaDirectory, '.npmrc');
        if (existsSync(npmrc)) copyFileSync(npmrc, join(stagingDirectory, '.npmrc'));
        run('npm', ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], stagingDirectory);
        rmSync(join(stagingDirectory, '.npmrc'), { force: true });

        rmSync(zipFile, { force: true });
        run('zip', ['-qr', zipFile, '.'], stagingDirectory);
        return files;
    } finally {
        rmSync(stagingDirectory, { recursive: true, force: true });
    }
}

if (process.argv[1] && resolve(process.argv[1]) === sourceFile) {
    if (!process.argv[2]) throw new Error('Usage: node scripts/build-lambda-zip.js <zip file>');
    const zipFile = resolve(process.argv[2]);
    const files = buildLambdaZip(resolve(dirname(sourceFile), '..'), zipFile);
    console.log(`Built ${zipFile} from ${files.join(', ')} with production dependencies.`);
}
