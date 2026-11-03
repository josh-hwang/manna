import { moduleInfo as a } from "@/app/(modules)/events/module";
import { moduleInfo as b } from "@/app/(modules)/tickets/module";
import { moduleInfo as c } from "@/app/(modules)/onsite/module";
import { moduleInfo as d } from "@/app/(modules)/insights/module";
import { Card, PageHeader } from "@/components/ui";

// 3주차 실습 확인용: 4명이 각자 module.ts의 owner를 바꿔 올리면 여기에 모두 보인다.
export default function TeamPage() {
  const modules = [a, b, c, d];
  return (
    <>
      <PageHeader title="우리 조" description="모듈별 담당자" />
      <div className="grid gap-4 sm:grid-cols-2">
        {modules.map((m) => (
          <Card key={m.letter} title={`${m.letter}. ${m.title}`}>
            <p className="text-2xl font-bold">{m.owner}</p>
          </Card>
        ))}
      </div>
    </>
  );
}
