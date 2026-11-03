import Link from "next/link";
import { signUp } from "../actions";
import { Button, Card, Field, Input, Notice, Select } from "@/components/ui";

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { error, next } = await searchParams;

  return (
    <div className="mx-auto max-w-md">
      <Card title="회원가입" description="실제 개인정보 대신 가짜 이름과 이메일을 써도 됩니다.">
        <form action={signUp} className="space-y-4">
          {typeof error === "string" && <Notice tone="error">{error}</Notice>}
          <input type="hidden" name="next" value={typeof next === "string" ? next : "/"} />
          <Field label="이름">
            <Input name="display_name" required maxLength={30} />
          </Field>
          <Field label="이메일">
            <Input name="email" type="email" autoComplete="email" required />
          </Field>
          <Field label="비밀번호" hint="6자 이상">
            <Input name="password" type="password" autoComplete="new-password" minLength={6} required />
          </Field>
          <Field label="나는" hint="주최자는 행사를 만들고 입장 체크인과 통계를 볼 수 있습니다.">
            <Select name="role" defaultValue="participant">
              <option value="participant">참가자</option>
              <option value="organizer">주최자</option>
            </Select>
          </Field>
          <Button type="submit" className="w-full">가입하기</Button>
          <p className="text-center text-sm text-muted">
            이미 계정이 있나요?{" "}
            <Link href="/login" className="font-semibold text-primary">로그인</Link>
          </p>
        </form>
      </Card>
    </div>
  );
}
