import express from 'express';

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

if (!process.env.VERCEL) {
  app.listen(4000, () => console.log('API on http://localhost:4000'));
}

export default app;