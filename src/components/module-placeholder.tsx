import type { ModuleInfo } from "@/lib/module-info";
import { Badge, Card, PageHeader } from "@/components/ui";

// 모듈 담당자가 첫 기능을 만들기 전까지 보이는 빈 화면.
// 각 모듈의 page.tsx에서 이 부품을 지우고 자기 화면으로 바꾸면 된다.
export function ModulePlaceholder({ info }: { info: ModuleInfo }) {
  return (
    <>
      <PageHeader
        title={info.title}
        description={
          <>
            {info.letter} 모듈 · 담당 <strong>{info.owner}</strong>
          </>
        }
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="필수 기능" description="세 가지 모두 만든다.">
          <ul className="space-y-2">
            {info.required.map((feature) => (
              <li key={feature} className="flex items-center gap-2">
                <Badge>예정</Badge> {feature}
              </li>
            ))}
          </ul>
        </Card>
        <Card title="확장 기능" description="필수를 끝낸 뒤 골라서 도전한다.">
          <ul className="list-inside list-disc space-y-1 text-sm text-muted">
            {info.optional.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </Card>
        <Card title="연결 지점" className="md:col-span-2">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold">받는 것</dt>
              <dd className="text-muted">{info.receives}</dd>
            </div>
            <div>
              <dt className="font-semibold">주는 것</dt>
              <dd className="text-muted">{info.gives}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </>
  );
}
