import type { MetadataRoute } from "next";
import { buildRobotsConfig } from "@/services/seo";

export default function robots(): MetadataRoute.Robots {
  return buildRobotsConfig();
}
