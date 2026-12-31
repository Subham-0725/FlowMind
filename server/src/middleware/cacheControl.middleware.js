/**
 * Prevents browsers and intermediaries from caching or revalidating
 * authenticated user-specific API responses (avoids unexpected HTTP 304).
 */
export const noStore = (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
};

export default noStore;
