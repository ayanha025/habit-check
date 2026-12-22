# 습관 체크

매일 하고 싶은 일을 목표로 만들고 완료를 기록하는 앱. 완료할수록 목표마다 있는 캐릭터가 자란다.
기록과 사진은 휴대폰 안에만 저장되고 서버로 보내지 않는다.

- 앱 열기: https://ayanha025.github.io/habit-check/ (아이폰: Safari → 공유 → 홈 화면에 추가)

## 개발

```
npm install
npm run dev      # http://localhost:5180
npm run check    # 문법 · 자료형 · 시험
npm run build    # dist/
```

`main` 에 올리면 GitHub Actions 가 검사하고 앱 주소에 올린다.

**주소와 IndexedDB 이름(`habit`)은 바꾸지 말 것.** 바꾸면 쓰던 사람의 기록이 보이지 않는다.

## 디자인 시스템

화면 부품은 `white-ds`(비공개 저장소에서 만든 완성본)를 `vendor/` 에 판을 정해 넣어 쓴다.
새 판으로 올리기: 디자인 시스템에서 `npm run build:package` → 나온 `.tgz` 를 `vendor/` 에 넣고 → `npm install ./vendor/white-ds-<판>.tgz` → 옛 파일 삭제.

## 안드로이드

`npm run android` (휴대폰을 연결했으면 `npm run android -- --install`). `android/signing/` 의 서명 열쇠는 저장소에 올리지 않는다.
