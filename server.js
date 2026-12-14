
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "30kb" }));

// Pemeriksaan server
app.get("/", (req, res) => {
  res.json({
    app: "OXVO AI",
    status: "online",
    version: "1.0.0"
  });
});

// Endpoint percakapan AI
app.post("/api/chat", async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "API Key belum diatur di Render."
      });
    }

    const messages = req.body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Pesan tidak boleh kosong."
      });
    }

    const allowedRoles = ["user", "assistant"];

    const input = messages.slice(-12).map(message => {
      if (
        !allowedRoles.includes(message.role) ||
        typeof message.content !== "string"
      ) {
        throw new Error("Format pesan tidak valid.");
      }

      return {
        role: message.role,
        content: message.content.slice(0, 5000)
      };
    });

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-6-luna",
          instructions:
            "Kamu adalah OXVO AI, asisten berbahasa Indonesia. " +
            "Jawab dengan jelas, ramah, dan langsung ke inti. " +
            "Bantu pengguna dalam coding, belajar, dan kreativitas. " +
            "Tetap ikuti aturan keselamatan yang berlaku.",
          input
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("AI API error:", data);
      return res.status(response.status).json({
        error: "Layanan AI mengalami kesalahan. Periksa konfigurasi API."
      });
    }

    const answer = (data.output || [])
      .filter(item => item.type === "message")
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    if (!answer) {
      return res.status(502).json({
        error: "AI tidak mengembalikan jawaban."
      });
    }

    res.json({ answer });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Terjadi kesalahan pada server OXVO AI."
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`OXVO AI berjalan pada port ${PORT}`);
});
