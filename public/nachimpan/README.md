# 🧭 나침반 · Compass

성격·행동 진단 웹앱 프로토타입. MBTI처럼 직관적인 4글자 코드를 주되, 점수는 공개된
Big Five(IPIP) 문항을 4축으로 재구성해 계산하고, **지난 1년의 실제 시도 기록**을 함께 봐서
"신중한 사람"과 "멈춘 사람"을 갈라 줍니다.

라이브: https://henry88587113-tech.github.io/nachimpan/

## 구성

```
index.html            화면 셸 (상단바 · 언어 선택 시트)
assets/app.css        디자인 (모바일 우선, 다크 + 골드)
assets/app.js         화면 렌더 · 언어 전환 · 결과지 · 체크리스트
assets/engine.js      30문항 메타데이터, 채점, localStorage 저장소
assets/data/*.js      ko · en · zh · ja · es · vi 문항/결과 문구 (직접 작성)
```

## 4축

| 순서 | + 극 | − 극 | 글자 |
|---|---|---|---|
| 1 | 추진력 (Drive) | 신중함 (Caution) | D / R |
| 2 | 실행 (Act) | 계획 (Plan) | A / P |
| 3 | 낙관 (Optimist) | 경계 (Guard) | O / G |
| 4 | 사람 (People) | 혼자 (Solo) | S / L |

문항 30개 = 4축 × 6문항(24) + 행동 확인 6문항(시도·정지 각 3).

## 판정 로직

- `시도 지수` = 최근 1년 실제 시도 문항 3개, `정지 지수` = 회피·미루기 문항 3개 (0~100)
- 성향이 신중 쪽(R 또는 G)일 때
  - 시도 지수 ≥ 55 → **검증된 신중** (말이 아니라 해 보고 판단)
  - 시도 지수 < 55 → **멈춤** (성향이 아니라 회피일 가능성)
- 성향이 돌진 쪽일 때
  - 정지 지수 ≥ 55 → **충동적 시도** (시작은 많은데 마무리가 약함)
  - 정지 지수 < 55 → **가속** (지금 속도 유지)

## 저장 (Firebase 연동 지점)

`assets/engine.js`의 `Compass.Store`가 localStorage에 저장합니다.
레코드는 기본 타입 필드만 가진 평면 객체라서 Firestore 문서로 바로 옮길 수 있습니다.

```js
// 예: Firebase 연결 시
Compass.Store.onSave = rec => db.collection('assessments').doc(rec.id).set(rec);
```

레코드 모양:

```json
{ "id":"...", "at":"2026-12-15T...", "lang":"ko", "code":"RAGS",
  "letters":["R","A","G","S"], "scores":{"1":25,"2":50,"3":25,"4":50},
  "trial":0, "stall":100, "mode":"stalled", "answers":[1,3,1,...], "v":1 }
```

## 정직하게 밝히는 것

- 문항은 공개된 IPIP(Big Five) 문항을 4축으로 재구성한 것이고, 4글자 조합은 자체 구성입니다.
  공개된 표준 검사가 아니며, 정확도 수치를 주장하지 않습니다.
- 자기보고 기반이라 의학적 진단이 아닙니다.
- 외부 유료 API 없음. 정적 파일만으로 동작합니다.

## 로컬 실행

```bash
python3 -m http.server 8000
# http://localhost:8000
```
