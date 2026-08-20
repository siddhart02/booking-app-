import Link from "next/link";

interface SiteHeaderProps {
  user?: { name: string; email: string } | null;
}

export function SiteHeader({ user }: SiteHeaderProps) {
  return (
    <header className="bg-surface shadow-sm sticky top-0 z-40">
      <div className="flex justify-between items-center w-full px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto h-16">
        <Link href="/" className="font-headline-md text-headline-md font-bold text-primary">
          CampusConnect
        </Link>

        {user ? (
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col text-right mr-2">
              <span className="font-label-md text-label-md text-on-surface">{user.name}</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">{user.email}</span>
            </div>
            <div
              className="w-10 h-10 rounded-full border border-outline-variant bg-primary-container text-on-primary-container flex items-center justify-center font-label-md text-label-md"
              aria-hidden
            >
              {user.name.charAt(0).toUpperCase()}
            </div>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="p-2 rounded-full hover:bg-surface-variant transition-colors text-primary"
                aria-label="Sign out"
                title="Sign out"
              >
                <span className="material-symbols-outlined" aria-hidden>
                  logout
                </span>
              </button>
            </form>
          </div>
        ) : (
          <Link
            href="/admin"
            className="text-on-surface-variant hover:text-primary transition-colors px-3 py-2 font-label-md text-label-md"
          >
            Admin
          </Link>
        )}
      </div>
    </header>
  );
}
