import { getVercelOidcToken } from "@vercel/oidc";

export async function hasBlobConfig(): Promise<boolean> {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) return true;
  if (!process.env.BLOB_STORE_ID?.trim()) return false;
  try {
    // Match the Blob SDK. Runtime OIDC can be scoped to the current request.
    return Boolean((await getVercelOidcToken()).trim());
  } catch {
    return false;
  }
}
