import type { StoragePort } from '../../domain/repositories';

export class R2StorageAdapter implements StoragePort {
  constructor(private readonly bucket: R2Bucket) {}

  async putObject(key: string, body: ArrayBuffer, contentType: string): Promise<void> {
    await this.bucket.put(key, body, {
      httpMetadata: { contentType },
    });
  }

  async getObject(key: string): Promise<{
    body: ReadableStream | null;
    contentType: string;
    etag: string;
  } | null> {
    const obj = await this.bucket.get(key);
    if (!obj) return null;
    return {
      body: obj.body,
      contentType: obj.httpMetadata?.contentType ?? 'application/octet-stream',
      etag: obj.httpEtag,
    };
  }

  async getObjectBytes(key: string): Promise<{
    bytes: Uint8Array;
    contentType: string;
  } | null> {
    const obj = await this.bucket.get(key);
    if (!obj) return null;
    const buffer = await obj.arrayBuffer();
    return {
      bytes: new Uint8Array(buffer),
      contentType: obj.httpMetadata?.contentType ?? 'application/octet-stream',
    };
  }
}
