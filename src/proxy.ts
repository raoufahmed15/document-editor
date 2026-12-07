export { updateSession as proxy } from "@/lib/supabase/middleware";

export const config = {
  matcher: ["/dashboard/:path*", "/documents/:path*", "/shared/:path*", "/login", "/signup"],
};
