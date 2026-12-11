import { Logo } from "@/components/logo";

export function LoadingScreen({ fullscreen = false }: { fullscreen?: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        fullscreen
          ? "fixed inset-0 z-[80] flex items-center justify-center bg-[#142c4c]/95"
          : "flex min-h-[420px] items-center justify-center"
      }
    >
      <div className="w-full max-w-sm px-6 text-center">
        <div className={fullscreen ? "flex justify-center text-white" : "flex justify-center"}>
          <Logo tone={fullscreen ? "light" : "dark"} />
        </div>
        <p className={`mt-6 text-lg font-bold ${fullscreen ? "text-white" : "text-[#142c4c]"}`}>Đang tải dữ liệu</p>
        <p className={`mt-1 text-sm ${fullscreen ? "text-white/70" : "text-muted"}`}>Kết nối cơ sở dữ liệu có thể mất vài giây.</p>
        <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-white/20">
          <div className="load-bar h-full w-1/3 rounded-full bg-[#f8b115]" />
        </div>
      </div>
    </div>
  );
}
