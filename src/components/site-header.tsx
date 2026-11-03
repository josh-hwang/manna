import Link from "next/link";
import { signOut } from "@/app/(auth)/actions";
import { getCurrentUser } from "@/lib/auth";
import { navItems, site } from "@/lib/site";
import { Badge, buttonClass } from "@/components/ui";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const isOrganizer = user?.profile.role === "organizer";
  const items = navItems.filter((item) => !item.organizerOnly || isOrganizer);

  return (
    <header className="sticky top-0 z-10 border-b border-border bg-surface/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/" className="text-lg font-bold">
          {site.name}
        </Link>

        <nav className="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
          {user &&
            items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium hover:bg-background"
              >
                {item.label}
              </Link>
            ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 text-sm">
          {user ? (
            <>
              <span className="hidden sm:inline">{user.profile.display_name}</span>
              <Badge tone={isOrganizer ? "primary" : "neutral"}>
                {isOrganizer ? "주최자" : "참가자"}
              </Badge>
              <form action={signOut}>
                <button className={buttonClass("ghost", "px-3 py-2")}>로그아웃</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClass("ghost", "px-3 py-2")}>
                로그인
              </Link>
              <Link href="/signup" className={buttonClass("primary", "px-3 py-2")}>
                회원가입
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
