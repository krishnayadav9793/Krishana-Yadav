"use client";

const HANDLE = "krishna_yadav_";

export const getCodeforcesStats = async () => {
  try {
    const response = await fetch(`/api/codeforces?handle=${encodeURIComponent(HANDLE)}`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    const data = await response.json();
    if (!response.ok || !data?.success) {
      return {
        success: false,
        solved: null,
        currentRating: null,
        maxRating: null,
        rank: null,
      };
    }

    return {
      success: true,
      solved: typeof data.solved === "number" ? data.solved : null,
      currentRating: typeof data.currentRating === "number" ? data.currentRating : null,
      maxRating: typeof data.maxRating === "number" ? data.maxRating : null,
      rank: typeof data.rank === "string" ? data.rank : null,
    };
  } catch {
    return {
      success: false,
      solved: null,
      currentRating: null,
      maxRating: null,
      rank: null,
    };
  }
};
