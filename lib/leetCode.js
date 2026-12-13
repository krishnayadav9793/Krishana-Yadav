"use client";

const USERNAME = "_krishna__yadav_";

export const getLeetCode = async () => {
  try {
    const response = await fetch(`/api/getleetcoderating?username=${encodeURIComponent(USERNAME)}`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    const data = await response.json();
    if (!response.ok || !data?.success) {
      return {
        success: false,
        totalSolved: null,
        rating: null,
        maxRating: null,
      };
    }

    return {
      success: true,
      totalSolved: typeof data.totalSolved === "number" ? data.totalSolved : null,
      rating: typeof data.rating === "number" ? data.rating : null,
      maxRating: typeof data.maxRating === "number" ? data.maxRating : null,
    };
  } catch {
    return {
      success: false,
      totalSolved: null,
      rating: null,
      maxRating: null,
    };
  }
};
