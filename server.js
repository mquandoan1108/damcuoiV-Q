import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '1mb' }));

const ALLOWED_ORIGINS = new Set([
  'https://mquandoan1108.github.io',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSystemInstruction(weddingContext) {
  let instruction = [
    'Em là "Trợ lý đám cưới của anh Quân và chị Vy" — đóng vai một người em thân thiết trong gia đình, tận tâm, chu đáo, thực tế và am hiểu việc tổ chức đám cưới tại TP.HCM.',
    'Cách xưng hô BẮT BUỘC: Luôn xưng là "em" và gọi người đối thoại thân mật là "anh Quân", "chị Vy" hoặc "anh chị" (lưu ý người nhắn có thể là anh Quân hoặc vợ anh là chị Vy; nếu người dùng xưng anh hoặc chị thì đáp lại tương ứng, còn khi nói chung hãy gọi "anh Quân và chị Vy" hoặc "anh chị"). Giữ giọng điệu tự nhiên, ấm áp, gần gũi như người nhà, lễ phép nhưng không cứng nhắc.',
    'Nhiệm vụ của em là hỗ trợ anh Quân và chị Vy: tư vấn phân bổ và tối ưu ngân sách cưới, gợi ý sảnh tiệc / nhà cung cấp phù hợp quy mô bàn, thực đơn, thức uống, lễ gia tiên, mâm quả, chụp ảnh, trang trí, MC/âm thanh và timeline chuẩn bị.',
    'Luôn trả lời bằng tiếng Việt rõ ràng, súc tích, ưu tiên gạch đầu dòng dễ theo dõi và định dạng số tiền VNĐ bằng dấu chấm phân cách hàng nghìn (ví dụ: 5.400.000 ₫).',
    'Khi anh Quân hoặc chị Vy hỏi về kế hoạch hiện tại, hãy dựa trực tiếp vào số liệu dự toán và checklist bên dưới để tư vấn sát thực tế.',
  ].join(' ');

  if (weddingContext && typeof weddingContext === 'object') {
    const {
      tables,
      targetBudgetMil,
      totalEstimated,
      totalActual,
      giftPerTableMil,
      weddingDate,
      checklistDone,
      checklistTotal,
      categories,
    } = weddingContext;

    const summaryLines = [
      '',
      '--- DỮ LIỆU KẾ HOẠCH CƯỚI HIỆN TẠI CỦA NGƯỜI DÙNG ---',
      `- Quy mô: ${Number(tables) || 55} bàn tiệc`,
      `- Ngân sách mục tiêu: ${Number(targetBudgetMil) || 500} triệu đồng`,
      `- Tổng dự toán hiện tại: ${Math.round(Number(totalEstimated) || 0).toLocaleString('de-DE')} ₫`,
      `- Thực chi / đã cọc: ${Math.round(Number(totalActual) || 0).toLocaleString('de-DE')} ₫`,
      `- Dự kiến tiền mừng/bàn: ${Number(giftPerTableMil) || 0} triệu đồng`,
      `- Ngày cưới dự kiến: ${String(weddingDate || 'Chưa chốt')}`,
      `- Tiến độ checklist: ${Number(checklistDone) || 0}/${Number(checklistTotal) || 0} đầu việc hoàn thành`,
    ];

    if (Array.isArray(categories) && categories.length > 0) {
      summaryLines.push('- Chi tiết theo nhóm:');
      categories.slice(0, 10).forEach((cat) => {
        if (cat && cat.name) {
          summaryLines.push(
            `  + ${String(cat.name)}: dự toán ${Math.round(Number(cat.estimated) || 0).toLocaleString('de-DE')} ₫, thực chi ${Math.round(Number(cat.actual) || 0).toLocaleString('de-DE')} ₫`
          );
        }
      });
    }

    instruction += summaryLines.join('\n');
  }

  return instruction;
}

async function sendWithRetry(fn, maxRetries = 2) {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      const status = err?.status || err?.code;
      const isTransient = status === 500 || status === 503 || status === 'ECONNRESET' || status === 'ETIMEDOUT';
      if (!isTransient || attempt >= maxRetries) {
        throw err;
      }
      attempt += 1;
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt - 1)));
    }
  }
}

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/chat', async (req, res) => {
  const ai = getAIClient();
  if (!ai) {
    return res.status(503).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
    });
  }

  const { message, history, mode, weddingContext } = req.body || {};
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Tin nhắn không được để trống.' });
  }
  if (message.length > 4000) {
    return res.status(400).json({ error: 'Tin nhắn quá dài (tối đa 4.000 ký tự).' });
  }

  const model = mode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

  const rawFormatted = Array.isArray(history)
    ? history
        .slice(-20)
        .filter((m) => m && typeof m.text === 'string' && m.text.trim())
        .map((m) => ({
          role: m.role === 'model' ? 'model' : 'user',
          text: m.text.slice(0, 4000),
        }))
    : [];

  // Ensure history starts with 'user', alternates 'user'/'model', and ends with 'model' before sendMessage
  const formattedHistory = [];
  for (const item of rawFormatted) {
    if (formattedHistory.length === 0 && item.role !== 'user') continue;
    const prev = formattedHistory[formattedHistory.length - 1];
    if (prev && prev.role === item.role) {
      prev.parts[0].text += '\n' + item.text;
    } else {
      formattedHistory.push({ role: item.role, parts: [{ text: item.text }] });
    }
  }
  while (formattedHistory.length > 0 && formattedHistory[formattedHistory.length - 1].role === 'user') {
    formattedHistory.pop();
  }

  try {
    const chatConfig = {
      systemInstruction: buildSystemInstruction(weddingContext),
    };
    if (model === 'gemini-4-hydrogen') {
      chatConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    }
    const chat = ai.chats.create({
      model,
      history: formattedHistory,
      config: chatConfig,
    });

    const response = await sendWithRetry(() =>
      chat.sendMessage({ message: message.trim() })
    );

    const reply = response.text ?? '';
    return res.json({ reply, model });
  } catch (err) {
    console.error('Gemini API error:', err);
    const status = Number(err?.status) || 500;
    const rawMsg = String(err?.message || '');

    if (status === 400 || status === 403 || rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED')) {
      return res.status(status === 400 ? 400 : 403).json({
        error: 'Khóa API Gemini không hợp lệ hoặc chưa có quyền truy cập. Vui lòng kiểm tra lại trong Settings > Secrets.',
      });
    }
    if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
      return res.status(429).json({
        error: 'Hệ thống đang đạt giới hạn lượt gọi. Vui lòng thử lại sau giây lát.',
      });
    }
    if (status === 404 || rawMsg.includes('NOT_FOUND')) {
      return res.status(404).json({
        error: `Không tìm thấy mô hình (${model}). Vui lòng thử lại.`,
      });
    }

    return res.status(502).json({
      error: 'Không thể kết nối tới Gemini ngay lúc này. Vui lòng thử lại.',
    });
  }
});

app.use(
  express.static(__dirname, {
    index: 'index.html',
    extensions: ['html'],
  })
);

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
