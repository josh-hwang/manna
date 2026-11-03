// 각 모듈 폴더의 module.ts가 이 모양을 따른다.
export type ModuleInfo = {
  letter: "A" | "B" | "C" | "D";
  title: string;
  owner: string; // 3주차 실습: 자기 이름으로 바꿔 올린다.
  required: string[];
  optional: string[];
  receives: string;
  gives: string;
};
