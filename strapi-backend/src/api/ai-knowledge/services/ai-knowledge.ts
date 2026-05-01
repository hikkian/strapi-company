import { factories } from '@strapi/strapi';
import path from 'path';

import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { QdrantClient } from '@qdrant/js-client-rest';

export default factories.createCoreService('api::ai-knowledge.ai-knowledge', ({ strapi }) => ({

  async removeFromVectorDb(id: number | string) {
    try {
      const qdrantUrl = process.env.VECTOR_DB_URL || 'http://company-qdrant:6333';
      const collectionName = 'company_main';
      const client = new QdrantClient({ url: qdrantUrl });

      strapi.log.info(`[AI Knowledge] Deleting vectors for source_id: ${id}`);

      await client.delete(collectionName, {
        wait: true,
        filter: {
          must: [
            {
              key: 'source_id',
              match: { value: String(id) },
            },
          ],
        },
      });

      strapi.log.info(`[AI Knowledge] ✅ Deleted vectors for source_id: ${id}`);
    } catch (err: any) {
      strapi.log.error(`[AI Knowledge] ❌ Qdrant deletion failed: ${err.message}`);
    }
  },

  async indexToVectorDb(id: number | string) {
    await (this as any).removeFromVectorDb(id);

    const config = await (strapi as any).documents('api::ai-config.ai-config').findFirst() as any;
    const geminiApiKey: string | undefined = config?.geminiApiKey;
    if (!geminiApiKey) throw new Error('Missing Gemini API Key in AI Config');

    const entry = await (strapi as any).documents('api::ai-knowledge.ai-knowledge').findOne({
      documentId: String(id),
      populate: ['file', 'product'] as any,
    }) as any;

    if (!entry || !entry.file || !entry.isActive) return;

    try {
      const filePath = path.join(process.cwd(), 'public', entry.file.url);
      const qdrantUrl = process.env.VECTOR_DB_URL || 'http://company-qdrant:6333';
      const collectionName = 'company_main';
      const client = new QdrantClient({ url: qdrantUrl });

      const embeddings = new GoogleGenerativeAIEmbeddings({
        apiKey: geminiApiKey,
        model: 'gemini-embedding-001',
      });

      // Создание коллекции если нет
      const collectionsResponse = await client.getCollections();
      if (!collectionsResponse.collections.some((c: any) => c.name === collectionName)) {
        const testVec = await embeddings.embedQuery('ping');
        await client.createCollection(collectionName, {
          vectors: { size: testVec.length, distance: 'Cosine' },
        });
      }

      const loader = new PDFLoader(filePath);
      const rawDocs = await loader.load();
      const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 200 });

      const docsWithMetadata = rawDocs.map(doc => ({
        ...doc,
        metadata: {
          ...doc.metadata,
          product_slug: entry.product?.slug ?? 'global',
          source_id: String(entry.id),
          title: entry.title || '',
        },
      }));

      const finalDocs = (await splitter.splitDocuments(docsWithMetadata))
        .filter(doc => doc.pageContent?.trim().length > 0);

      strapi.log.info(`[AI Knowledge] ${finalDocs.length} chunks ready for embedding`);

      // Детерминированный числовой ID на основе entry.id
      const numericSourceId = Math.abs(
        String(entry.id).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
      ) % 100000;

      const BATCH_SIZE = 20;
      const points: any[] = [];

      for (let i = 0; i < finalDocs.length; i += BATCH_SIZE) {
        const batch = finalDocs.slice(i, i + BATCH_SIZE);
        const vectors = await embeddings.embedDocuments(batch.map(d => d.pageContent));

        strapi.log.info(
          `[AI Knowledge] Batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(finalDocs.length / BATCH_SIZE)} embedded`
        );

        for (let j = 0; j < batch.length; j++) {
          points.push({
            id: numericSourceId * 100000 + (i + j),
            vector: vectors[j],
            payload: {
              pageContent: batch[j].pageContent,
              ...batch[j].metadata,
            },
          });
        }
      }

      await client.upsert(collectionName, { wait: true, points });
      strapi.log.info(`[AI Knowledge] ✅ Indexed: "${entry.title}" (${points.length} vectors)`);

    } catch (err: any) {
      strapi.log.error(`[AI Knowledge] ❌ Qdrant indexing failed: ${err.message}`);
      throw err;
    }
  },

}));