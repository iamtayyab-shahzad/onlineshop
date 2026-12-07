/** The one real address of the website (www). Every canonical link, sitemap entry and share card uses it. */
export const SITE_URL = "https://www.onlinekaryana.store";
export const SITE_NAME = "Online Karyana";
export const SITE_TAGLINE = "Grocery home delivery in Musa Khel";
export const SITE_DESCRIPTION =
  "Online Karyana: order rice, flour, oil, tea, spices and daily groceries online with home delivery in Musa Khel and the surrounding wandas. Order by voice or by photo of your list.";

/**
 * "How to order" video (home, help and empty cart screens), served from our own site so no
 * outside service can take it down. Portrait phone screen recording, compressed for phones.
 * To replace it: put the new file in public/videos and bump ?v= so phones don't keep the old one.
 * Empty src hides the video button everywhere.
 */
export const HOW_TO_ORDER_VIDEO = {
  src: "/videos/how-to-order.mp4?v=1",
  poster: "/videos/how-to-order.jpg?v=1",
} as const;
