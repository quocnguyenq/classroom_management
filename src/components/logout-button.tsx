"use client";

export function LogoutButton({ href }: { href: string }) {
  return (
    <button
      type="button"
      className="text-base font-bold text-teal"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.assign(href);
      }}
    >
      Đăng xuất
    </button>
  );
}
