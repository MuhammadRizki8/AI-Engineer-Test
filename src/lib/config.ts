export const COHERE_API_KEY = process.env.COHERE_API_KEY || '';
export const EMBED_MODEL_NAME = process.env.COHERE_EMBED_MODEL || 'embed-multilingual-v3.0';
export const RERANK_MODEL_NAME = process.env.COHERE_RERANK_MODEL || 'rerank-multilingual-v3.0';
// Local uploads directory for storing raw PDFs during development/runtime on Node.js
export const UPLOADS_DIR = 'data/uploads';
// Preview text length for Recent Ingests UI
export const PREVIEW_CHAR_COUNT = 200;
