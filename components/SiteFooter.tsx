export function SiteFooter() {
  return (
    <footer className="bg-campus-blue-dark py-8 px-margin-mobile md:px-margin-desktop mt-auto">
      <div className="w-full max-w-container-max mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="font-headline-md text-headline-md text-on-primary">CampusConnect</div>
        <div className="font-body-sm text-body-sm text-surface-variant opacity-80">
          Campus Meeting Room Booking
        </div>
      </div>
    </footer>
  );
}
