/** The answer of a site without a backend. With one (API_URL), next.config.ts sends the whole of /api there and this is never asked. */
export const GET = () => Response.json({ accounts: false });
