"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="font-serif text-3xl">Không tải được trang</h1>
      <p className="mt-3 text-sm text-muted">Hãy thử lại. Nếu vừa cài đặt, kiểm tra DATABASE_URL và đã chạy npm run db:setup.</p>
      <button type="button" className="mt-5 rounded-lg bg-[#f8b115] px-4 py-2 text-sm font-bold text-[#142c4c]" onClick={reset}>
        Thử lại
      </button>
    </div>
  );
}
