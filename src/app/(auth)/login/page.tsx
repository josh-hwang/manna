import Link from "next/link";
import { signIn } from "../actions";
import { Button, Card, Field, Input, Notice } from "@/components/ui";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error, next, notice } = await searchParams;

  return (
    <div className="mx-auto max-w-md">
      <Card title="로그인">
        <form action={signIn} className="space-y-4">
          {typeof error === "string" && <Notice tone="error">{error}</Notice>}
          {notice === "check-email" && (
            <Notice>가입 확인 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인하세요.</Notice>
          )}
          <input type="hidden" name="next" value={typeof next === "string" ? next : "/"} />
          <Field label="이메일">
            <Input name="email" type="email" autoComplete="email" required />
          </Field>
          <Field label="비밀번호">
            <Input name="password" type="password" autoComplete="current-password" required />
          </Field>
          <Button type="submit" className="w-full">로그인</Button>
          <p className="text-center text-sm text-muted">
            계정이 없나요?{" "}
            <Link href="/signup" className="font-semibold text-primary">회원가입</Link>
          </p>
        </form>
      </Card>
    </div>
  );
}
