import fetch from "node-fetch";

export async function fetchNews(ticker, days = 30) {

  const fromDate = new Date(Date.now() - days * 86400000);
  const from = fromDate.toISOString().split("T")[0];

  const toDate = new Date(fromDate.getTime() + 7 * 86400000);
  const to = toDate.toISOString().split("T")[0];


  const url = `https://newsapi.org/v2/everything?q=${ticker}&from=${from}&to=${to}&sortBy=popularity&language=en&pageSize=20&apiKey=${process.env.NEWS_API_KEY}`;

  const res = await fetch(url);
  const data = await res.json();

  return (data.articles || []).map(a => ({
    title: a.title,
    description: a.description,
    // include content when available for more accurate sentiment targeting
    content: a.content || a.description || "",
    date: a.publishedAt.split("T")[0]
  }));
}
