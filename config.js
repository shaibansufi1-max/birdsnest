/* ============================================================
   BIRDS NEST RESORT — LANDING PAGE SETTINGS
   ------------------------------------------------------------
   TO CHANGE THE HERO VIDEO:
   1. Replace the link between the quotes on the line below.
   2. Save this file and refresh the page. That's it.

   Works with a direct video link (.mp4 or .webm) or a YouTube link.
   Example:
     heroVideoUrl: "https://your-site.com/videos/bnr-may-month-update.mp4",

   RIGHT NOW it plays assets/hero-loop.mp4 — a light 14-second silent
   clip cut from the homepage video on birdsnestresort.in (0:19–0:34).
   Replace it with the May month update footage when you have the link.
   ============================================================ */
window.BIRDSNEST_CONFIG = {
  // 👇 PASTE YOUR VIDEO LINK HERE
  heroVideoUrl: "assets/hero-loop.mp4",

  // The still picture shown behind/until the video loads
  heroPosterUrl: "assets/hero-poster.webp",

  // Contact (shown on buttons and used for WhatsApp links)
  whatsappNumber: "919004485525",
  phoneNumber: "+919004485525",
  phoneDisplay: "+91 90044 85525",

  // Meta Pixel — the resort's existing pixel from birdsnestresort.in.
  // Leave blank ("") to switch tracking off.
  metaPixelId: "4466264413610232",

  // Fallback poster for the final CTA section
  ctaPosterUrl: "assets/hero-poster.webp"
};
