import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DAYMARK",
    short_name: "DAYMARK",
    description: "Your life, intentionally lived.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf8f4",
    theme_color: "#1f4d3a",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
