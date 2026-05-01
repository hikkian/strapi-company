import { GoogleGenerativeAI } from '@google/generative-ai';
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { QdrantClient } from '@qdrant/js-client-rest';
import { getOutboundDispatcher } from '../../../utils/network';

const outboundDispatcher = getOutboundDispatcher();
const AI_CHAT_SOURCE_ID = '1';
const PUBLIC_SITE_URL = process.env.PUBLIC_SITE_URL || 'https://company.local';

type ChatPayload = {
  sessionId?: string;
  chatInput?: string;
  history?: { role: 'user' | 'model'; text: string }[];
};

const PRODUCT_KEYWORDS: Record<string, string> = {
  'axon': 'axon',
  'informatica': 'informatica',
  'idmc': 'informatica',
  'powercenter': 'informatica',
  'citrix': 'citrix',
  'netscaler': 'citrix',
  'vdi': 'citrix',
  'selena': 'selena',
  'kms': 'kms',
  'lighthouse': 'kms',
  'nice': 'nice-actimize',
  'actimize': 'nice-actimize',
};

const SMALL_TALK_PATTERNS = [
  /^привет/i, /^здравствуй/i, /^добрый/i, /^хай/i, /^hello/i, /^hi\b/i,
  /как дела/i, /как ты/i, /как поживаешь/i, /что умеешь/i, /кто ты/i,
  /ты кто/i, /расскажи о себе/i, /что ты такое/i,
];

function detectProductSlug(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [keyword, slug] of Object.entries(PRODUCT_KEYWORDS)) {
    if (lower.includes(keyword)) return slug;
  }
  return null;
}

async function sendLeadToBitrix(leadData: {
  fullName: string;
  phone: string;
  email: string;
  comment: string;
  sourceId: string;
  productName?: string;
}, log: any): Promise<void> {
  const bitrixUrl = process.env.BITRIX_LEAD_URL || '';
  const bitrixApiKey = process.env.BITRIX_API_KEY || '';

  if (!bitrixUrl) {
    log.warn(`[chat] BITRIX_LEAD_URL not set, lead not sent`);
    return;
  }

  const nameParts = leadData.fullName.split(' ');
  const firstName = nameParts[0] !== 'none' ? nameParts[0] : '';
  const lastName = nameParts.slice(1).join(' ');

  const formData = new URLSearchParams();
  formData.append('title', `Лид с сайта company.local — ${leadData.fullName}`);
  formData.append('name', firstName);
  formData.append('lastName', lastName !== 'none' ? lastName : '');
  formData.append('phone', leadData.phone !== 'none' ? leadData.phone : '');
  formData.append('email', leadData.email !== 'none' ? leadData.email : '');
  formData.append('comment', leadData.comment || '');
  formData.append('source_id', leadData.sourceId);
  if (leadData.productName && leadData.productName !== 'global') {
    formData.append('productName', leadData.productName);
  }

  log.info(`[chat] 📤 Sending lead to Bitrix: ${bitrixUrl} | source_id=${leadData.sourceId} | product=${leadData.productName} | name=${leadData.fullName} | phone=${leadData.phone} | email=${leadData.email}`);

  const response = await fetch(bitrixUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-API-KEY': bitrixApiKey,
    },
    body: formData.toString(),
    signal: AbortSignal.timeout(10000),
    ...(outboundDispatcher ? { dispatcher: outboundDispatcher } : {}),
  });

  if (!response.ok) {
    const responseText = await response.text().catch(() => '');
    throw new Error(`Bitrix responded ${response.status}: ${responseText}`);
  }

  const result = await response.json().catch(() => ({}));
  log.info(`[chat] ✅ Lead sent to Bitrix: ${JSON.stringify(result)}`);
}

export default {
  async proxy(ctx) {
    const { sessionId, chatInput, history = [] } = (ctx.request.body || {}) as ChatPayload;

    if (!sessionId || !chatInput?.trim()) {
      return ctx.badRequest('Expected body: { sessionId: string, chatInput: string }');
    }

    if (chatInput.length > 2000) {
      return ctx.badRequest('Сообщение слишком длинное (максимум 2000 символов)');
    }

    if (!Array.isArray(history) || history.length > 40) {
      return ctx.badRequest('История слишком длинная');
    }

    // --- 1. ОЧИСТКА ИСТОРИИ ДЛЯ GEMINI (ВСТАВЛЯТЬ СЮДА) ---
    let cleanHistory = history
      .filter(h => h.text && h.text.trim().length > 0)
      .map(h => ({
        role: h.role,
        parts: [{ text: h.text }],
      }));

    // Удаляем из начала всё, что не 'user'
    while (cleanHistory.length > 0 && cleanHistory[0].role !== 'user') {
      cleanHistory.shift();
    }

    // Берем последние 10, но снова проверяем, чтобы первым был user
    let finalHistory = cleanHistory.slice(-10);
    if (finalHistory.length > 0 && finalHistory[0].role !== 'user') {
      finalHistory.shift();
    }
    // -------------------------------------------------------

    const config = await (strapi as any).documents('api::ai-config.ai-config').findFirst() as any;
    const geminiApiKey: string = config?.geminiApiKey;
    const systemPrompt: string = config?.systemPrompt || 'You are a helpful assistant.';
    const collectionName: string = 'company_main';

    if (!geminiApiKey) {
      return ctx.internalServerError('Gemini API key is not configured.');
    }

    try {
      const qdrantUrl = process.env.VECTOR_DB_URL || 'http://company-qdrant:6333';
      const client = new QdrantClient({ url: qdrantUrl });
      const genAI = new GoogleGenerativeAI(geminiApiKey);

      // ✅ Small talk
      const isSmallTalk = SMALL_TALK_PATTERNS.some(p => p.test(chatInput.trim()));

      if (isSmallTalk) {
        strapi.log.info(`[chat] Small talk detected, skipping search`);
        const smallTalkModel = genAI.getGenerativeModel({
          model: 'gemini-2.5-flash',
          systemInstruction: { role: 'user', parts: [{ text: systemPrompt }] },
        });

        // Используем finalHistory
        const smallTalkChat = smallTalkModel.startChat({ history: finalHistory });
        const smallTalkResult = await smallTalkChat.sendMessage(chatInput);

        return ctx.send({
          reply: smallTalkResult.response.text(),
          detectedProduct: 'global',
          sourcesFound: 0,
        });
      }

      let context = '';
      let detectedProduct = 'global';
      let sourcesFound = 0;

      // Поиск продукта по очищенной истории
      const historyText = finalHistory.map(h => h.parts[0].text).join(' ');
      const fullText = `${historyText} ${chatInput}`;
      const productSlug = detectProductSlug(fullText);

      if (productSlug) {
        strapi.log.info(`[chat] Product detected: ${productSlug}, searching Qdrant...`);
        const embeddings = new GoogleGenerativeAIEmbeddings({
          apiKey: geminiApiKey,
          model: 'gemini-embedding-001',
        });

        const questionVector = await embeddings.embedQuery(fullText);
        const searchResult = await client.search(collectionName, {
          vector: questionVector,
          limit: 5,
          score_threshold: 0.45,
          with_payload: true,
          filter: {
            must: [{ key: 'product_slug', match: { value: productSlug } }],
          },
        });

        sourcesFound = searchResult.length;
        if (searchResult.length > 0) {
          detectedProduct = productSlug;
          context = searchResult
            .map((r, i) => `[${i + 1}] ${r.payload?.pageContent || ''}`)
            .join('\n\n---\n\n');
        }
      } else {
        // Fallback to the public website when no product-specific context is found.
        try {
          const siteResponse = await fetch(PUBLIC_SITE_URL, { signal: AbortSignal.timeout(5000) });
          const siteText = await siteResponse.text();
          const plainText = siteText
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim().slice(0, 4000);
          context = `Information from the public company website:\n\n${plainText}`;
        } catch (e) { }
      }

      const contextBlock = context ? `${context}\n\n---\n\n` : 'No specific information found.\n\n';
      const fullSystemPrompt = `${systemPrompt}\n\nТЕХНИЧЕСКИЙ КОНТЕКСТ:\n${contextBlock}`;

      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        systemInstruction: { role: 'user', parts: [{ text: fullSystemPrompt }] },
      });

      // Используем finalHistory здесь тоже
      const chat = model.startChat({ history: finalHistory });
      const result = await chat.sendMessage(chatInput);
      let reply = result.response.text();

      // --- ЛИДОГЕНЕРАЦИЯ ---
      const leadTriggerMatch = reply.match(/\[LEAD_TRIGGER:\s*([^\]]+)\]/);

      if (leadTriggerMatch) {
        reply = reply.replace(leadTriggerMatch[0], '').trim();

        const parts = leadTriggerMatch[1].split('|').map((s: string) => s.trim());
        const fullName = parts[0] || 'none';
        const phone = parts[1] || 'none';
        const email = parts[2] || 'none';
        const comment = parts[3] || '';

        const hasName = fullName !== 'none' && fullName.length > 0;
        const hasContact = (phone !== 'none' && phone.length > 0) || (email !== 'none' && email.length > 0);
        const hasComment = comment.length > 0;

        strapi.log.info(`[chat] 🎯 Lead detected: ${fullName} | ${phone} | ${email} | comment: "${comment}" | valid: name=${hasName}, contact=${hasContact}, comment=${hasComment}`);

        if (hasName && hasContact && hasComment) {
          let aiDirection = 'Организация работы'; // Значение по умолчанию
          try {
            const historyText = finalHistory.map(h => h.parts[0].text).join('\n');
            const classificationPrompt = `Определи к какому из двух направлений IT-решений относится этот диалог с клиентом: "Организация работы" или "Data & AI Аналитика".\nОтветь строго одним из этих двух названий без кавычек и лишних слов.\n\nДиалог:\n${historyText}\nКлиент: ${chatInput}`;
            
            const classificationModel = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
            const classificationResult = await classificationModel.generateContent(classificationPrompt);
            const classifiedText = classificationResult.response.text().trim();
            
            if (classifiedText.includes('Data & AI Аналитика')) {
              aiDirection = 'Data & AI Аналитика';
            } else if (classifiedText.includes('Организация работы')) {
              aiDirection = 'Организация работы';
            }
            strapi.log.info(`[chat] 🧠 AI classified direction: ${aiDirection} (Raw: ${classifiedText})`);
          } catch (clsErr: any) {
            strapi.log.error(`[chat] ❌ AI classification failed, using default: ${clsErr.message}`);
          }

          sendLeadToBitrix({ fullName, phone, email, comment, sourceId: AI_CHAT_SOURCE_ID, productName: aiDirection }, strapi.log).catch((e: any) => {
            const cause = e.cause ? ` | cause: ${e.cause?.code || e.cause?.message || e.cause}` : '';
            strapi.log.error(`[chat] ❌ Bitrix lead failed: ${e.message}${cause}`);
          });
        } else {
          strapi.log.warn(`[chat] ⚠️ Lead skipped — missing required fields: name=${hasName}, contact=${hasContact}, comment=${hasComment}`);
        }
      }
      // --- КОНЕЦ ЛИДОГЕНЕРАЦИИ ---

      return ctx.send({
        reply,
        detectedProduct,
        sourcesFound
      });

    } catch (err: any) {
      strapi.log.error(`[chat] ❌ Error: ${err.message}`);
      return ctx.internalServerError('Chat service error.');
    }
  },
};