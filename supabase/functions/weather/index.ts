import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// 聚合天气 API Key：必须通过 Supabase Edge Function Secret 注入，禁止硬编码
// 本地/线上设置：supabase secrets set JUHE_API_KEY=<你的key>
const JUHE_API_KEY = Deno.env.get("JUHE_API_KEY");
const WEATHER_API_URL = "https://apis.juhe.cn/simpleWeather/query";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (!JUHE_API_KEY) {
    return new Response(
      JSON.stringify({ error: "Weather API key is not configured" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  try {
    const url = new URL(req.url);
    const city = url.searchParams.get("city");

    if (!city) {
      return new Response(
        JSON.stringify({ error: "City parameter is required" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const weatherUrl = `${WEATHER_API_URL}?key=${JUHE_API_KEY}&city=${encodeURIComponent(city)}`;
    const weatherResponse = await fetch(weatherUrl);
    const weatherData = await weatherResponse.json();

    // 聚合数据在业务错误时仍返回 HTTP 200，需按 error_code 转成明确的失败响应，
    // 否则前端只会看到空白天气卡片，无法定位是 key 无效还是城市名不对。
    if (weatherData?.error_code && weatherData.error_code !== 0) {
      return new Response(
        JSON.stringify({
          error: `天气服务返回错误：${weatherData.reason ?? "未知原因"}`,
          error_code: weatherData.error_code,
        }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(JSON.stringify(weatherData), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});