# AE WigglePanel

선택한 After Effects 프로퍼티에 부드럽고 반복 가능한 Wiggle Expression을 적용하는 도킹형 ScriptUI 패널입니다.

> 개인용으로 GPT를 사용하여 만들었으며 다른 환경에서 작동하지 않을 수 있습니다.

## 주요 기능

- Amount, Speed, Smooth 설정
- X·Y·Z 축별 선택 적용
- 축마다 서로 다른 Wiggle 값을 덮어쓰기 방식으로 설정
- 지정한 Loop Time마다 자연스럽게 이어지는 반복 움직임
- 시간 샘플 평균 방식의 Smooth 처리
- X/Y 이동 궤적 Preview
- 여러 프로퍼티 동시 적용
- Apply/Remove 실행과 AE Undo 지원

Position, Rotation, Scale, Slider, Puppet 등 Expression을 적용할 수 있는 수치 프로퍼티를 가능한 범위에서 지원합니다.

## 조작 범위

- Amount 슬라이더: `0~2`, 숫자 직접 입력은 상한 없음
- Speed 슬라이더: `0~2`, 숫자 직접 입력은 상한 없음
- Smooth: `0~100%`
- Loop Time 슬라이더: `0~10초`, 숫자 직접 입력은 상한 없음

## 설치

1. `WigglePanel.jsx`를 After Effects 설치 폴더의 다음 위치에 복사합니다.

   ```text
   Support Files\Scripts\ScriptUI Panels
   ```

2. After Effects를 완전히 종료한 뒤 다시 실행합니다.
3. `Window > WigglePanel`에서 패널을 엽니다.

## 사용 방법

1. 타임라인에서 Expression 적용이 가능한 프로퍼티를 선택합니다.
2. Amount, Speed, Smooth와 필요한 축을 설정합니다.
3. 반복이 필요하면 Loop를 켜고 Loop Time을 설정합니다.
4. `Apply`를 눌러 적용하거나 `Remove`를 눌러 Expression을 제거합니다.

같은 프로퍼티에 다른 축 설정을 추가로 적용하면 기존 WigglePanel 설정을 읽어 선택한 축만 갱신합니다.

## 확인 환경

- Adobe After Effects 2025
- Adobe After Effects 2026
- Windows

다른 버전, macOS, 다른 언어 또는 다른 환경에서는 동작이 다를 수 있습니다.

