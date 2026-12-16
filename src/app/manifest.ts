import type { MetadataRoute } from "next";

// Lets customers add MyFarm to their phone's home screen and open it like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MyFarm · Organic produce, pre-booked",
    short_name: "MyFarm",
    description: "Pre-book organic produce from our farm, delivered fresh in 10 to 15 days.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf6ee",
    theme_color: "#2f5d34",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
