import { PageHeader } from "@/components/ui";
import { programs } from "@/content/site";

export const metadata = { title: "Chương trình" };

export default function ProgramsPage() {
  return (
    <>
      <PageHeader title="Chương trình" lede="Ba chương trình đang mở. Sĩ số và giáo viên được chốt khi xếp lớp." />
      <div className="grid gap-4 md:grid-cols-3">
        {programs.map((program) => (
          <article key={program.code} className="rounded-xl border border-line bg-card p-5">
            <p className="text-xs tracking-widest text-teal">{program.code}</p>
            <h2 className="mt-2 font-serif text-2xl">{program.name}</h2>
            <p className="mt-3 text-sm text-muted">{program.summary}</p>
            <p className="mt-4 text-sm">{program.length}</p>
          </article>
        ))}
      </div>
    </>
  );
}
