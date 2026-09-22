import path from "path";

type FileProviderConfig = {
  resolve: string;
  id: string;
  options: Record<string, unknown>;
};

const parseBoolean = (value: string | undefined, fallback: boolean) =>
  value === undefined ? fallback : ["true", "1", "yes"].includes(value.toLowerCase());

const normalizeLegacyMinioUrl = (endpoint?: string) => {
  if (!endpoint) return undefined;
  const withScheme = /^https?:\/\//.test(endpoint) ? endpoint : `https://${endpoint}`;
  return new URL(withScheme).toString().replace(/\/+$/, "");
};

const getS3Providers = (): FileProviderConfig[] => {
  const hasS3Config = Boolean(
    process.env.S3_FILE_URL || process.env.S3_ACCESS_KEY_ID || process.env.S3_SECRET_ACCESS_KEY || process.env.S3_BUCKET || process.env.S3_ENDPOINT
  );
  const legacyMinioUrl = hasS3Config ? undefined : normalizeLegacyMinioUrl(process.env.MINIO_ENDPOINT);
  const legacyMinioBucket = process.env.MINIO_BUCKET || "medusa-media";
  const s3 = {
    accessKeyId: hasS3Config ? process.env.S3_ACCESS_KEY_ID : process.env.MINIO_ACCESS_KEY,
    secretAccessKey: hasS3Config ? process.env.S3_SECRET_ACCESS_KEY : process.env.MINIO_SECRET_KEY,
    bucket: hasS3Config ? process.env.S3_BUCKET : legacyMinioUrl ? legacyMinioBucket : undefined,
    endpoint: hasS3Config ? process.env.S3_ENDPOINT : legacyMinioUrl,
    region: process.env.S3_REGION || "us-east-1",
    fileUrl: hasS3Config ? process.env.S3_FILE_URL : legacyMinioUrl ? `${legacyMinioUrl}/${legacyMinioBucket}` : undefined,
    forcePathStyle: parseBoolean(process.env.S3_FORCE_PATH_STYLE, Boolean(legacyMinioUrl)),
    acl: process.env.S3_ACL || false,
  };
  const s3Required = { S3_ACCESS_KEY_ID: s3.accessKeyId, S3_SECRET_ACCESS_KEY: s3.secretAccessKey, S3_BUCKET: s3.bucket, S3_FILE_URL: s3.fileUrl };
  const s3Enabled = Object.values(s3Required).every(Boolean);

  if (!s3Enabled) {
    const missing = Object.entries(s3Required).filter(([, value]) => !value).map(([name]) => name);
    console.warn(
      `STORAGE_DRIVER=s3 but S3 file storage is only partially configured - missing: ${missing.join(", ")}. Falling back to local file storage.`
    );
    return getLocalProviders();
  }

  return [{
    resolve: "@medusajs/medusa/file-s3",
    id: "s3",
    options: {
      file_url: s3.fileUrl,
      access_key_id: s3.accessKeyId,
      secret_access_key: s3.secretAccessKey,
      region: s3.region,
      bucket: s3.bucket,
      endpoint: s3.endpoint,
      acl: s3.acl,
      download_file_duration: 24 * 60 * 60,
      additional_client_config: { forcePathStyle: s3.forcePathStyle },
    },
  }];
};

const getLocalProviders = (): FileProviderConfig[] => {
  const uploadDir = process.env.LOCAL_UPLOAD_DIR
    ? path.resolve(process.env.LOCAL_UPLOAD_DIR)
    : path.resolve(process.cwd(), "static");

  if (!process.env.LOCAL_UPLOAD_DIR) {
    console.warn(
      `LOCAL_UPLOAD_DIR is not set - defaulting to "${uploadDir}" (relative to the current working directory). ` +
      `Set LOCAL_UPLOAD_DIR to an absolute path for production so uploads don't move between "pnpm dev" and a built "pnpm start".`
    );
  }

  return [{
    resolve: "@medusajs/medusa/file-local",
    id: "local",
    options: {
      upload_dir: uploadDir,
      backend_url: `${process.env.BACKEND_URL || "http://localhost:9000"}/static`,
    },
  }];
};

/**
 * Selects the file-storage provider based on STORAGE_DRIVER ("local" | "s3", default "local").
 * "s3" also supports the legacy MINIO_* variable fallback documented in .env.template.
 */
export const getFileStorageProviders = (): FileProviderConfig[] => {
  const driver = (process.env.STORAGE_DRIVER || "local").toLowerCase();
  return driver === "s3" ? getS3Providers() : getLocalProviders();
};
