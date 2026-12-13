import { NextResponse } from "next/server";

const DEFAULT_HANDLE = "krishna_yadav_";
const CODEFORCES_API = "https://codeforces.com/api";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const handle = (searchParams.get("handle") || DEFAULT_HANDLE).trim();

  try {
    const [infoRes, statusRes] = await Promise.all([
      fetch(`${CODEFORCES_API}/user.info?handles=${encodeURIComponent(handle)}`, {
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 300 },
      }),
      fetch(`${CODEFORCES_API}/user.status?handle=${encodeURIComponent(handle)}&from=1&count=10000`, {
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 300 },
      }),
    ]);

    if (!infoRes.ok || !statusRes.ok) {
      throw new Error(`Codeforces API HTTP ${infoRes.status}/${statusRes.status}`);
    }

    const [infoJson, statusJson] = await Promise.all([infoRes.json(), statusRes.json()]);

    if (infoJson?.status !== "OK" || !infoJson?.result?.[0]) {
      throw new Error(infoJson?.comment || "Invalid Codeforces user.info response");
    }

    const user = infoJson.result[0];
    const currentRating = typeof user.rating === "number" ? user.rating : null;
    const maxRating = typeof user.maxRating === "number" ? user.maxRating : null;
    const rank = typeof user.rank === "string" ? user.rank : null;

    let solved = null;
    if (statusJson?.status === "OK" && Array.isArray(statusJson.result)) {
      const uniqueSolved = new Set();
      for (const sub of statusJson.result) {
        if (sub.verdict === "OK" && sub.problem) {
          const problemKey = `${sub.problem.contestId ?? "local"}-${sub.problem.index ?? sub.problem.name ?? ""}`;
          uniqueSolved.add(problemKey);
        }
      }
      solved = uniqueSolved.size;
    }

    return NextResponse.json({
      success: solved !== null || currentRating !== null,
      solved,
      currentRating,
      maxRating,
      rank,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        solved: null,
        currentRating: null,
        maxRating: null,
        rank: null,
        error: `Failed to fetch Codeforces stats: ${error.message}`,
      },
      { status: 502 }
    );
  }
}
