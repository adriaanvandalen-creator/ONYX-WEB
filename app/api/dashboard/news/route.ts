import { route } from "@/lib/api";
import { saveNews } from "@/lib/dashboard/news";
import { newsSchema } from "@/lib/validation/dashboard";

export const POST = route({ auth: "staff", permission: "canPublishNews", schema: newsSchema }, async ({ input, user, ip }) => saveNews(null, input, user, ip));
