import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ deleteFileS3: vi.fn() }));
vi.mock('@/app/api/v1/storage/lib/s3Storage', () => ({ deleteFileS3: mocks.deleteFileS3 }));

import { isInStorage, removeFile } from './storage';

describe('storage path guards', () => {
  let dir: string;
  let storage: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'daylog-'));
    storage = path.join(dir, 'storage');
    fs.mkdirSync(storage);
    vi.stubEnv('STORAGE_PATH', storage);
    mocks.deleteFileS3.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('only accepts paths inside STORAGE_PATH', () => {
    expect(isInStorage(path.join(storage, 'a.png'))).toBe(true);
    expect(isInStorage(path.join(storage, '..', 'a.png'))).toBe(false);
    expect(isInStorage(`${storage}-old/a.png`)).toBe(false);
    expect(isInStorage('/etc/passwd')).toBe(false);
  });

  it('never deletes local files outside STORAGE_PATH', () => {
    const outside = path.join(dir, 'app.js');
    const inside = path.join(storage, 'a.png');
    fs.writeFileSync(outside, '');
    fs.writeFileSync(inside, '');

    removeFile(outside);
    removeFile(inside);

    expect(fs.existsSync(outside)).toBe(true);
    expect(fs.existsSync(inside)).toBe(false);
  });

  it('only deletes S3 objects with the S3- key prefix', () => {
    removeFile('S3other/key');
    removeFile('S3-abc.png');
    expect(mocks.deleteFileS3).toHaveBeenCalledTimes(1);
    expect(mocks.deleteFileS3).toHaveBeenCalledWith('S3-abc.png');
  });
});
