import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// 智谱 API Key：必须通过 Supabase Edge Function Secret 注入，禁止硬编码
// 本地/线上设置：supabase secrets set ZHIPU_API_KEY=<你的key>
const ZHIPU_API_KEY = Deno.env.get("ZHIPU_API_KEY");
const ZHIPU_API_URL = "https://open.bigmodel.cn/api/paas/v4/chat/completions";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (!ZHIPU_API_KEY) {
    return new Response(
      JSON.stringify({ error: "ZhipuAI API key is not configured" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      }
    );

    const { data: { user } } = await supabaseClient.auth.getUser();

    if (!user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        {
          status: 401,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const { location, cropType, startDate, endDate, weather } = await req.json();

    if (!location || !cropType || !startDate || !endDate) {
      return new Response(
        JSON.stringify({ error: "Location, crop type, start date and end date are required" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

    const weatherInfo = weather ? `当前天气：温度${weather.temperature}°C，湿度${weather.humidity}%，${weather.info}，风向${weather.direct}，风力${weather.power}，空气质量指数${weather.aqi}。` : "";

    const prompt = `你是一位经验丰富的农业专家，专注于病虫害预警和防控。请根据以下信息生成详细的病虫害预警和防治方案：

地理位置：${location}
农作物类型：${cropType}
时间范围：${startDate} 至 ${endDate}（共${daysDiff}天）
${weatherInfo}

请提供：
1. 在该时间段内最可能发生的主要病虫害类型（选择1-2个最可能的）
2. 风险等级评估（low/medium/high）
3. 详细的AI分析报告，包括：
   - 病虫害发生的气候条件分析
   - 该地区和作物的易感性分析
   - 预计发病时间和规律
   - 危害程度预测
4. 详细的防治方案，包括：
   - 预防措施（3-4条）
   - 监测要点（2-3条）
   - 药剂防治方案（具体药剂名称、使用时间、用量）
   - 物理防治或生态防治方法
   - 注意事项

请以JSON格式返回，格式如下：
{
  "pest_type": "主要病虫害名称",
  "risk_level": "风险等级（low/medium/high）",
  "ai_analysis": "详细的AI分析报告（200-400字）",
  "prevention_measures": "详细防治方案，包含预防、监测、药剂防治、物理防治等多个方面，每条措施之间用换行符分隔"
}

请确保建议专业、科学、详细且易于农民理解和执行。`;

    const zhipuResponse = await fetch(ZHIPU_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${ZHIPU_API_KEY}`,
      },
      body: JSON.stringify({
        model: "glm-4-flash",
        messages: [
          {
            role: "system",
            content: "你是一位专业的农业病虫害防控专家，拥有丰富的植物保护知识和实践经验。你的回答应该准确、专业、详细且实用。"
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        stream: false,
      }),
    });

    if (!zhipuResponse.ok) {
      const errorText = await zhipuResponse.text();
      console.error("ZhipuAI API error:", errorText);
      throw new Error("ZhipuAI API request failed");
    }

    const aiResponse = await zhipuResponse.json();
    const aiContent = aiResponse.choices?.[0]?.message?.content;
    if (!aiContent) {
      throw new Error("AI 未返回有效内容，请重试");
    }

    let pestWarningData;
    try {
      const jsonMatch = aiContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        pestWarningData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch {
      pestWarningData = {
        pest_type: "病虫害预警",
        risk_level: "medium",
        ai_analysis: "基于当前条件的综合分析显示，该作物存在一定的病虫害风险。建议加强田间监测，及时采取防治措施。",
        prevention_measures: aiContent,
      };
    }

    const { data: insertedWarning, error: insertError } = await supabaseClient
      .from("pest_warnings")
      .insert({
        location: location,
        crop_type: cropType,
        pest_type: pestWarningData.pest_type,
        risk_level: pestWarningData.risk_level,
        prevention_measures: pestWarningData.prevention_measures,
        ai_analysis: pestWarningData.ai_analysis,
        start_date: startDate,
        end_date: endDate,
        valid_from: startDate,
        valid_to: endDate,
        weather_data: weather || null,
        user_id: user.id,
      })
      .select()
      .single();

    if (insertError) {
      throw insertError;
    }

    return new Response(
      JSON.stringify({
        success: true,
        warning: insertedWarning,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error:", error);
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
