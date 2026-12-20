import { NotFoundStage } from "@/components/site/maintenance";

export const metadata = { title: "Page not found | ONYX RP", robots: { index: false } };

export default function NotFound() {
  return <NotFoundStage />;
}
