import { NextResponse } from "next/server";

const DEFAULT_USERNAME = "_krishna__yadav_";
const LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql";

async function fetchLeetCodeStats(username) {
  const payload = {
    query: `
      query userPortfolioStats($username: String!) {
        matchedUser(username: $username) {
          submitStatsGlobal {
            acSubmissionNum {
              difficulty
              count
            }
          }
        }
        userContestRanking(username: $username) {
          rating
          globalRanking
          topPercentage
          attendedContestsCount
        }
        userContestRankingHistory(username: $username) {
          attended
          rating
        }
      }
    `,
    variables: { username },
  };

  const response = await fetch(LEETCODE_GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Referer: "https://leetcode.com",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    throw new Error(`LeetCode GraphQL HTTP ${response.status}`);
  }

  const result = await response.json();
  if (result?.errors?.length) {
    throw new Error(result.errors[0]?.message || "LeetCode GraphQL error");
  }

  const matchedUser = result?.data?.matchedUser;
  if (!matchedUser) {
    return {
      success: false,
      totalSolved: null,
      rating: null,
      maxRating: null,
      error: "LeetCode user not found.",
    };
  }

  const acList = matchedUser?.submitStatsGlobal?.acSubmissionNum || [];
  const allEntry = acList.find((item) => item.difficulty === "All");
  const totalSolved = typeof allEntry?.count === "number" ? allEntry.count : null;

  const rankingInfo = result?.data?.userContestRanking;
  const rankingHistory = result?.data?.userContestRankingHistory || [];

  let rating = null;
  let maxRating = null;

  if (rankingInfo && typeof rankingInfo.rating === "number") {
    rating = Math.round(rankingInfo.rating);
    const attendedRatings = rankingHistory
      .filter((h) => h.attended && typeof h.rating === "number")
      .map((h) => h.rating);
    const maxVal = attendedRatings.length > 0 ? Math.max(...attendedRatings, rankingInfo.rating) : rankingInfo.rating;
    maxRating = Math.round(maxVal);
  }

  return {
    success: totalSolved !== null || rating !== null,
    totalSolved,
    rating,
    maxRating,
    globalRank: rankingInfo?.globalRanking ?? null,
    topPercentage: rankingInfo?.topPercentage ?? null,
  };
}

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const username = (searchParams.get("username") || DEFAULT_USERNAME).trim();

  try {
    const stats = await fetchLeetCodeStats(username);
    return NextResponse.json(stats, { status: stats.success ? 200 : 502 });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        totalSolved: null,
        rating: null,
        maxRating: null,
        error: `Failed to fetch LeetCode stats: ${error.message}`,
      },
      { status: 502 }
    );
  }
}

export async function POST(req) {
  let username = DEFAULT_USERNAME;
  try {
    const body = await req.json();
    if (body?.username && typeof body.username === "string") {
      username = body.username.trim();
    }
  } catch {
    // Use default username if request body is empty/invalid JSON
  }

  try {
    const stats = await fetchLeetCodeStats(username);
    return NextResponse.json(stats, { status: stats.success ? 200 : 502 });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        totalSolved: null,
        rating: null,
        maxRating: null,
        error: `Failed to fetch LeetCode stats: ${error.message}`,
      },
      { status: 502 }
    );
  }
}
