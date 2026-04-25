import { ChromaClient } from 'chromadb';

const chroma = new ChromaClient({ path: 'http://localhost:8000' });

async function check() {
  try {
    const collections = await chroma.listCollections();
    console.log('Collections:', collections.length);
    for (const col of collections) {
      const collection = await chroma.getCollection({ name: col.name, embeddingFunction: { generate: async () => [] } });
      const count = await collection.count();
      console.log(`- ${col.name}: ${count} records`);
    }
  } catch (e: any) {
    console.error('Error:', e.message);
  }
}

check();
