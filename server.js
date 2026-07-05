import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' })); // 이미지(base64)가 크기 때문에 넉넉하게 설정
app.use(express.static('public')); // index.html을 public 폴더에 두면 정적 서빙됨

// Google AI Studio (https://aistudio.google.com/apikey) 에서 무료로 발급받은 키
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_API_URL =
  `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

// 코디 무드보드 이미지 생성용 (완전 무료, API 키 불필요)
// 참고: 업로드한 사진을 합성하는 것이 아니라, 추천 코디를 표현한 별도의 이미지입니다.
const MOODBOARD_BASE_URL = 'https://image.pollinations.ai/prompt';

if (!GEMINI_API_KEY) {
  console.warn('⚠️  GEMINI_API_KEY가 설정되지 않았습니다. .env 파일을 확인하세요.');
}

app.post('/api/recommend', async (req, res) => {
  try {
    const { mediaType, base64Data, styleList, tpoLabel } = req.body;

    if (!mediaType || !base64Data || !styleList || !tpoLabel) {
      return res.status(400).json({ error: '필수 항목이 누락되었습니다.' });
    }

    const prompt =
      '업로드된 인물 사진을 참고해서 패션 코디를 추천해줘.\n' +
      '선호 스타일: ' + styleList + '\n' +
      'TPO(상황): ' + tpoLabel + '\n\n' +
      '아래 JSON 형식으로만 답변해. 다른 설명이나 마크다운은 절대 포함하지 마.\n' +
      '각 desc는 20자 이내로 짧게 작성해.\n' +
      'moodboardPrompt는 이 코디를 표현하는 flat lay(옷을 평면에 배치한 사진) 스타일의\n' +
      '영어 이미지 생성 프롬프트로 작성해. 인물은 포함하지 말고 옷과 소품만 묘사해.\n' +
      '{\n' +
      '  "title": "코디 이름 (예: 미니멀 데이트룩)",\n' +
      '  "items": [\n' +
      '    {"category": "아우터", "name": "아이템명", "desc": "짧은 설명"},\n' +
      '    {"category": "상의", "name": "아이템명", "desc": "짧은 설명"},\n' +
      '    {"category": "하의", "name": "아이템명", "desc": "짧은 설명"},\n' +
      '    {"category": "신발", "name": "아이템명", "desc": "짧은 설명"},\n' +
      '    {"category": "포인트 아이템", "name": "아이템명", "desc": "짧은 설명"}\n' +
      '  ],\n' +
      '  "tip": "전체적인 스타일링 팁 한두 문장",\n' +
      '  "moodboardPrompt": "flat lay photo of [영어로 아이템들과 색감, 분위기 묘사], editorial fashion photography, clean background, top-down view"\n' +
      '}';

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mediaType, data: base64Data } },
            ],
          },
        ],
        generationConfig: {
          maxOutputTokens: 2048,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Gemini API 오류:', response.status, errText);
      return res.status(502).json({ error: 'AI 서버 호출에 실패했습니다.' });
    }

    const data = await response.json();
    const textBlock =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    let cleaned = textBlock.replace(/```json|```/g, '').trim();

    // 혹시 앞뒤에 다른 텍스트가 섞여 있어도 가장 바깥쪽 { ... } 블록만 추출
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.slice(firstBrace, lastBrace + 1);
    }

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      console.error('JSON 파싱 실패. 원본 응답:', textBlock);
      return res.status(502).json({ error: 'AI 응답을 해석하지 못했습니다. 다시 시도해주세요.' });
    }

    // 코디를 표현한 무드보드 이미지 (완전 무료, API 키 불필요)
    // 업로드한 사진을 합성하는 것이 아니라, 옷/소품을 표현한 별도의 이미지입니다.
    let generatedImage = null;
    if (parsed.moodboardPrompt) {
      const encodedPrompt = encodeURIComponent(parsed.moodboardPrompt);
      generatedImage = `${MOODBOARD_BASE_URL}/${encodedPrompt}?width=768&height=768&nologo=true`;
    }

    parsed.generatedImage = generatedImage;
    res.json(parsed);
  } catch (err) {
    console.error('서버 오류:', err);
    res.status(500).json({ error: '서버 오류가 발생했습니다.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`서버 실행 중: http://localhost:${PORT}`);
});