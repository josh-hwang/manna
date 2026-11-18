// DB 함수가 던지는 오류 코드(0011_registration.sql)를 화면 문구로 바꾼다. 없는 코드는 일반 문구.
const messages: Record<string, string> = {
  closed: "신청을 받지 않는 행사입니다.",
  not_invited: "초대받은 분만 신청할 수 있습니다. 받으신 개인 링크로 다시 들어와 주세요.",
  full: "정원이 마감되었습니다.",
  duplicate: "이미 등록된 분입니다.",
  not_owner: "내 행사에서만 등록할 수 있습니다.",
  bad_input: "이름(40자 이내)과 구분(20자 이내)을 확인해 주세요.",
};

export function errorMessage(message: string | undefined): string {
  const code = Object.keys(messages).find((k) => message?.includes(k));
  return code ? messages[code] : "처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
}

// 주소의 ?error= 값 → 문구. 알려진 코드만 통과시킨다.
export function errorFromParam(code: string | string[] | undefined): string | null {
  const c = Array.isArray(code) ? code[0] : code;
  if (!c) return null;
  return c in messages ? messages[c] : "처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
}
