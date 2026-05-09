const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const OpenAI = require('openai');
const Anthropic = require('@anthropic-ai/sdk');
require('dotenv').config();

const app = express();
app.use(express.json());

const gemini = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const claude = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.post('/run', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: 'No prompt' });

  try {
    const geminiModel = gemini.getGenerativeModel({ model: "gemini-pro" });
    const wolf = await geminiModel.generateContent(`Expand this into 5 angles: ${prompt}`);
    const wolfText = wolf.response.text();

    const lion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: `From these 5 angles, kill 4. Keep 1: ${wolfText}` }]
    });
    const lionText = lion.choices[0].message.content;

    const fox = await claude.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 300,
      messages: [{ role: 'user', content: `Rewrite this for WhatsApp broadcast: ${lionText}` }]
    });
    const foxText = fox.content[0].text;

    res.json({ wolf: wolfText, lion: lionText, fox: foxText });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log('◇ injected env (3) from.env');
  console.log('S.E. Global OS v1: Online');
});
