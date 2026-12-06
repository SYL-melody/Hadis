export const localProviderId = "hadis-local";
export const localModelId = "hadis-test";
export const localModelKey = "hadis-synthetic-key";

export function localModelEndpoint(value: string): URL {
  const url = new URL(value);
  if (
    url.protocol !== "http:" ||
    url.hostname !== "127.0.0.1" ||
    !url.port ||
    url.pathname !== "/v1" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("Use a loopback model endpoint at http://127.0.0.1:<port>/v1.");
  }
  return url;
}
