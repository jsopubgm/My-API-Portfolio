export default async (req) => {
  if (req.method !== "GET") return Response.json({ error: "Method not allowed." }, { status: 405 });

  // Set OPENWEATHER_API_KEY in Netlify environment variables. Never commit secrets.
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) return Response.json({ error: "Weather is not configured. Add OPENWEATHER_API_KEY in Netlify." }, { status: 503 });

  try {
    const url = new URL("https://api.openweathermap.org/data/2.5/weather");
    url.searchParams.set("q", "Guimba,Nueva Ecija,PH");
    url.searchParams.set("units", "metric");
    url.searchParams.set("appid", apiKey);
    const response = await fetch(url);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("OpenWeather error:", response.status, data.message || "Unknown error");
      return Response.json({ error: "Weather provider request failed. Check the Netlify API key and OpenWeather account." }, { status: response.status === 401 ? 502 : response.status });
    }
    return Response.json(data, { headers: { "Cache-Control": "public, max-age=300" } });
  } catch (error) {
    console.error("Weather function error:", error);
    return Response.json({ error: "Unable to load weather." }, { status: 500 });
  }
};
