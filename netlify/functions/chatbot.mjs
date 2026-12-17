export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405 });
  }

  // Add GEMINI_API_KEY in Netlify environment variables. Never commit the key.
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Chatbot is not configured. Add GEMINI_API_KEY in Netlify environment variables." },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const message = String(body?.message || "").trim().slice(0, 500);
    const history = Array.isArray(body?.history) ? body.history.slice(-8) : [];
    if (!message) {
      return Response.json({ error: "Please enter a question." }, { status: 400 });
    }

    const contents = [
      ...history
        .filter((item) => item && (item.role === "user" || item.role === "model"))
        .map((item) => ({
          role: item.role,
          parts: [{ text: String(item.text || "").slice(0, 1000) }]
        })),
      { role: "user", parts: [{ text: message }] }
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "You are the friendly assistant for a student's personal portfolio. The owner is a BS Information Technology student in the Philippines. Their GitHub username is sikretong-pintuan. Their interests include technology, programming, music, and learning. Answer clearly and briefly. Do not invent personal facts."
            }]
          },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 350 }
        })
      }
    );

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Gemini API error:", response.status, result.error?.message || "Unknown error");
      const message = response.status === 400 || response.status === 403
        ? "Gemini rejected the API key or request. Check that GEMINI_API_KEY is valid and the Generative Language API is enabled."
        : "Gemini could not complete the request. Please try again later.";
      return Response.json({ error: message }, { status: 502 });
    }

    const reply = result.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    return Response.json({ reply: reply || "Please try asking again." });
  } catch (error) {
    console.error("Chatbot error:", error);
    return Response.json({ error: "Unable to contact Gemini. Please try again." }, { status: 500 });
  }
};
