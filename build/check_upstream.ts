import { appendFileSync } from "fs";

const pageListUrl = "https://wiki.facepunch.com/gmod/~pagelist?format=json";
const requestTimeout = 20_000;

async function findUnavailabilityReason(): Promise<string | null> {
  try {
    const response = await fetch(pageListUrl, {
      signal: AbortSignal.timeout(requestTimeout),
    });

    if (!response.ok) return `it responded with HTTP ${response.status}`;
    if (!Array.isArray(await response.json())) return "it did not return a page list";

    return null;
  } catch (error) {
    return `the request failed (${error})`;
  }
}

const reason = await findUnavailabilityReason();
const available = reason === null;

if (!available) {
  console.log(
    `::warning title=Release skipped::wiki.facepunch.com is unavailable because ${reason}. The currently published mirror stays live.`,
  );
}

const outputFile = process.env.GITHUB_OUTPUT;
if (outputFile) appendFileSync(outputFile, `available=${available}\n`);
