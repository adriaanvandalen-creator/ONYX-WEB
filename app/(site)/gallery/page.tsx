import { SectionHeading } from "@/components/brand/heading";
import { GalleryWall } from "@/components/site/gallery-wall";
import { getGallery } from "@/lib/data/public";
import { pageMeta } from "@/lib/seo";
import { getCurrentUser } from "@/lib/session";
import { GALLERY_CATEGORIES } from "@/lib/validation/public";

export const generateMetadata = () => pageMeta({ title: "Gallery", description: "Cars, houses, interiors and street life from ONYX RP. Players can send in their own shots.", path: "/gallery" });

export default async function GalleryPage() {
  const [shots, user] = await Promise.all([getGallery(), getCurrentUser()]);
  return (
    <div className="container pb-28 pt-[calc(var(--header-h)+3rem)]">
      <SectionHeading as="h1" auto size="xl" title="Gallery" intro="Houses, cars and city life. Took a good one in town? Send it in." className="mb-10" />
      <GalleryWall shots={shots} signedIn={Boolean(user)} categories={GALLERY_CATEGORIES} />
    </div>
  );
}
