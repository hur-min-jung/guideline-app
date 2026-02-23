# 📋 지침 기반 업무처리 안내 앱

사례 질문을 하면 업로드된 지침·규정·매뉴얼을 근거로 처리 절차를 안내하는 앱입니다.

---

## 🚀 배포 방법 (Vercel 무료)

### 준비물
1. **GitHub 계정** → [github.com](https://github.com) (무료)
2. **Vercel 계정** → [vercel.com](https://vercel.com) (무료, GitHub으로 로그인)
3. **Anthropic API 키** → [console.anthropic.com](https://console.anthropic.com) (유료, 사용량 기반)

---

### 1단계: GitHub에 프로젝트 올리기

#### 방법 A: GitHub 웹사이트에서 직접 (가장 쉬움)

1. [github.com](https://github.com) 로그인
2. 오른쪽 위 **+** 버튼 → **New repository** 클릭
3. Repository name에 `guideline-app` 입력
4. **Create repository** 클릭
5. 생성된 페이지에서 **uploading an existing file** 링크 클릭
6. 이 프로젝트의 **모든 파일과 폴더**를 드래그하여 업로드
   - `package.json`
   - `vite.config.js`
   - `vercel.json`
   - `index.html`
   - `api/` 폴더 (chat.js 포함)
   - `src/` 폴더 (main.jsx, App.jsx 포함)
7. **Commit changes** 클릭

#### 방법 B: 터미널 사용 (Git 설치 필요)

```bash
cd guideline-deploy
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/내아이디/guideline-app.git
git push -u origin main
```

---

### 2단계: Anthropic API 키 발급

1. [console.anthropic.com](https://console.anthropic.com) 접속 및 회원가입
2. 왼쪽 메뉴에서 **API Keys** 클릭
3. **Create Key** 버튼 클릭
4. 생성된 키 (`sk-ant-...`로 시작) 를 복사하여 안전한 곳에 보관

> ⚠️ API 키는 유료입니다. 질문 1회당 대략 50~200원 정도 비용이 발생합니다.
> 월 사용량 한도를 설정할 수 있습니다 (Settings → Limits).

---

### 3단계: Vercel에서 배포

1. [vercel.com](https://vercel.com) 접속 → **GitHub 계정으로 로그인**
2. **Add New...** → **Project** 클릭
3. GitHub 저장소 목록에서 `guideline-app` 선택 → **Import**
4. ⭐ **Environment Variables** 섹션에서:
   - Name: `ANTHROPIC_API_KEY`
   - Value: 2단계에서 복사한 API 키 붙여넣기
   - **Add** 클릭
5. **Deploy** 클릭
6. 2~3분 후 배포 완료! 
   - `https://guideline-app-xxxxx.vercel.app` 같은 주소가 생성됩니다

---

### 4단계: 다른 사람에게 공유

배포된 URL을 동료에게 공유하면 바로 사용할 수 있습니다!

- 📱 모바일에서도 사용 가능
- 💾 각자의 브라우저에 데이터가 저장됨
- 🔒 API 키는 서버에서 안전하게 관리됨

---

## ❓ 자주 묻는 질문

### Q: 비용이 얼마나 드나요?
- **Vercel 호스팅**: 무료 (월 100GB 대역폭)
- **Anthropic API**: 사용량 기반 과금
  - 질문 1회당 약 50~200원 (지침 분량에 따라 다름)
  - [console.anthropic.com](https://console.anthropic.com) → Settings에서 월 한도 설정 가능

### Q: 동시에 여러 사람이 써도 되나요?
네! 각 사용자의 지침과 대화는 **각자의 브라우저**에 저장되므로 서로 영향 없이 사용할 수 있습니다.

### Q: 지침 데이터가 외부로 유출되나요?
지침 텍스트는 질문할 때만 Anthropic API로 전송되며, Anthropic은 API를 통해 전송된 데이터를 학습에 사용하지 않습니다. 지침 파일 자체는 각 사용자의 브라우저(localStorage)에만 저장됩니다.

### Q: URL을 바꾸고 싶어요
Vercel 프로젝트 설정 → Domains에서 커스텀 도메인을 연결하거나, 무료 `.vercel.app` 서브도메인 이름을 변경할 수 있습니다.

### Q: 업데이트하려면?
GitHub 저장소에서 파일을 수정하면 Vercel이 자동으로 재배포합니다.

---

## 📁 프로젝트 구조

```
guideline-deploy/
├── api/
│   └── chat.js          ← API 프록시 (서버에서 API 키 관리)
├── src/
│   ├── main.jsx         ← 앱 진입점
│   └── App.jsx          ← 메인 앱 코드
├── index.html           ← HTML 템플릿
├── package.json         ← 의존성 패키지 목록
├── vite.config.js       ← 빌드 설정
├── vercel.json          ← Vercel 배포 설정
├── .env.example         ← 환경변수 예시
└── README.md            ← 이 파일
```
