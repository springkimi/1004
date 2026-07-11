const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-5.4-mini";

function isValidDate(str) {
  return typeof str === "string" && /^\d{4}-\d{2}-\d{2}$/.test(str);
}

function isValidTime(str) {
  return typeof str === "string" && /^\d{2}:\d{2}$/.test(str);
}

function sanitizeNumbers(candidate) {
  const unique = [...new Set((candidate || []).filter((n) => Number.isInteger(n) && n >= 1 && n <= 45))];
  while (unique.length < 6) {
    const n = Math.floor(Math.random() * 45) + 1;
    if (!unique.includes(n)) unique.push(n);
  }
  return unique.slice(0, 6).sort((a, b) => a - b);
}

function sanitizeBonus(candidate, main) {
  if (Number.isInteger(candidate) && candidate >= 1 && candidate <= 45 && !main.includes(candidate)) {
    return candidate;
  }
  let bonus;
  do {
    bonus = Math.floor(Math.random() * 45) + 1;
  } while (main.includes(bonus));
  return bonus;
}

async function saveSajuResult(record) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return;

  try {
    const insertRes = await fetch(`${supabaseUrl}/rest/v1/saju_results`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify(record),
    });
    if (!insertRes.ok) {
      console.error("Supabase insert failed:", await insertRes.text());
    }
  } catch (err) {
    console.error("Supabase insert error:", err);
  }
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "POST 요청만 지원합니다." });
    return;
  }

  const { birthDate, birthTime, calendarType, gender } = req.body || {};

  if (!isValidDate(birthDate) || !isValidTime(birthTime)) {
    res.status(400).json({ error: "생년월일(YYYY-MM-DD)과 태어난 시간(HH:MM)을 올바르게 입력해주세요." });
    return;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "서버에 OPENAI_API_KEY가 설정되어 있지 않습니다." });
    return;
  }

  const calendarLabel = calendarType === "lunar" ? "음력" : "양력";
  const genderLabel = gender === "male" ? "남자" : "여자";

  const systemPrompt = [
    "당신은 정통 사주명리학(四柱命理學)에 능통한 전문가입니다.",
    "사용자의 생년월일시로 사주팔자를 간단히 분석하고, 그 기운의 특징(오행 균형, 강한 기운 등)에 어울리는 로또 번호를 추천합니다.",
    "반드시 아래 JSON 형식으로만 답변하세요. 다른 텍스트를 절대 포함하지 마세요.",
    '{"analysis": "사주 분석 요약 (한국어 3~4문장)", "numbers": [1~45 사이 서로 다른 정수 6개], "bonus": "1~45 사이 정수 1개, numbers와 겹치지 않음", "reason": "번호 추천 근거 (한국어 1~2문장)"}',
  ].join("\n");

  const userPrompt = `생년월일: ${birthDate} (${calendarLabel})\n태어난 시간: ${birthTime}\n성별: ${genderLabel}`;

  try {
    const openaiRes = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!openaiRes.ok) {
      const errBody = await openaiRes.text();
      res.status(502).json({ error: "OpenAI 요청에 실패했습니다.", detail: errBody });
      return;
    }

    const data = await openaiRes.json();
    const content = data?.choices?.[0]?.message?.content;

    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = {};
    }

    const numbers = sanitizeNumbers(parsed.numbers);
    const bonus = sanitizeBonus(parsed.bonus, numbers);
    const analysis = typeof parsed.analysis === "string" ? parsed.analysis : "사주 분석 결과를 불러오지 못했습니다.";
    const reason = typeof parsed.reason === "string" ? parsed.reason : "";

    await saveSajuResult({
      birth_date: birthDate,
      birth_time: birthTime,
      calendar_type: calendarType === "lunar" ? "lunar" : "solar",
      gender: gender === "male" ? "male" : "female",
      analysis,
      reason,
      numbers,
      bonus,
    });

    res.status(200).json({ analysis, reason, numbers, bonus });
  } catch (err) {
    res.status(500).json({ error: "서버 오류가 발생했습니다.", detail: String(err) });
  }
};
