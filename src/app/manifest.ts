import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Loan Client Book",
    short_name: "Client Book",
    description: "Mobile-first loan client management app",
    start_url: "/",
    display: "standalone",
    background_color: "#eef2f1",
    theme_color: "#0b5d4b",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
