import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// 智谱 API Key：必须通过 Supabase Edge Function Secret 注入，禁止硬编码
// 设置：supabase secrets set ZHIPU_API_KEY=<你的key>
const ZHIPU_API_KEY = Deno.env.get("ZHIPU_API_KEY");
const ZHIPU_API_URL = "https://open.bigmodel.cn/api/paas/v4/chat/completions";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  if (!ZHIPU_API_KEY) {
    return new Response(
      JSON.stringify({ error: "ZhipuAI API key is not configured" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    // 校验登录态（与 generate-pest-warning 一致）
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
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { cropType, fieldArea, soilType, plantingHistory } = await req.json();

    // 入参校验
    if (!cropType || !fieldArea || !soilType) {
      return new Response(
        JSON.stringify({ error: "作物类型、田地面积和土壤类型为必填项" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const area = Number(fieldArea);
    if (!Number.isFinite(area) || area <= 0) {
      return new Response(
        JSON.stringify({ error: "田地面积必须为正数" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const historyText = plantingHistory?.trim()
      ? plantingHistory.trim()
      : "未提供种植历史";

    const prompt = `你是一位经验丰富的农业技术专家。请根据以下田地信息，生成科学、具体、可执行的种植作业方案。

作物类型：${cropType}
田地面积：${area} 亩
土壤类型：${soilType}
近3年种植历史：${historyText}

请严格以如下 JSON 格式返回（不要包含任何 JSON 之外的文字、解释或代码块标记）：
{
  "fertilizer_plan": {
    "baseApplication": { "npk": "基肥氮磷钾用量与肥料类型", "organic": "有机肥用量与类型", "timing": "基肥施用时间" },
    "topDressing": { "first": "第一次追肥", "second": "第二次追肥", "third": "第三次追肥" },
    "notes": "施肥注意事项"
  },
  "irrigation_plan": {
    "frequency": "灌溉频率",
    "amount": "每次灌溉量",
    "timing": "最佳灌溉时间",
    "method": "推荐灌溉方式",
    "criticalPeriods": ["关键灌溉期1", "关键灌溉期2"],
    "notes": "灌溉注意事项"
  },
  "rotation_suggestions": "结合种植历史的轮作/休耕建议，可分段换行，200字以内"
}

要求：
1. 所有用量、时间、次数必须针对「${cropType}」和「${soilType}」给出具体建议，不要给通用模板。
2. 用量按每亩计算，便于农户按 ${area} 亩换算。
3. 结合种植历史避开连作障碍。
4. 建议应专业、科学、符合中国农业生产实际。`;

    const zhipuResponse = await fetch(ZHIPU_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ZHIPU_API_KEY}`,
      },
      body: JSON.stringify({
        model: "glm-4-flash",
        messages: [
          {
            role: "system",
            content: "你是中国农业技术专家，只输出符合要求的 JSON，不输出任何多余文字。",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.7,
        stream: false,
      }),
    });

    if (!zhipuResponse.ok) {
      const errorText = await zhipuResponse.text();
      console.error("ZhipuAI API error:", errorText);
      throw new Error("AI 服务暂时不可用，请稍后重试");
    }

    const aiResponse = await zhipuResponse.json();
    const aiContent = aiResponse.choices?.[0]?.message?.content;
    if (!aiContent) {
      throw new Error("AI 未返回有效内容");
    }

    // 从返回文本中提取 JSON（兼容模型偶尔带说明文字或代码块）
    let plan;
    try {
      const match = aiContent.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("No JSON found");
      plan = JSON.parse(match[0]);
    } catch {
      console.error("Failed to parse AI response:", aiContent);
      throw new Error("AI 返回格式异常，请重试");
    }

    // 兜底：保证前端所需字段存在，避免展示 undefined
    const result = {
      fertilizer_plan: {
        baseApplication: plan.fertilizer_plan?.baseApplication ?? {},
        topDressing: plan.fertilizer_plan?.topDressing ?? {},
        notes: plan.fertilizer_plan?.notes ?? "",
      },
      irrigation_plan: {
        frequency: plan.irrigation_plan?.frequency ?? "",
        amount: plan.irrigation_plan?.amount ?? "",
        timing: plan.irrigation_plan?.timing ?? "",
        method: plan.irrigation_plan?.method ?? "",
        criticalPeriods: Array.isArray(plan.irrigation_plan?.criticalPeriods)
          ? plan.irrigation_plan.criticalPeriods
          : [],
        notes: plan.irrigation_plan?.notes ?? "",
      },
      rotation_suggestions:
        typeof plan.rotation_suggestions === "string" ? plan.rotation_suggestions : "",
    };

    return new Response(
      JSON.stringify({ success: true, plan: result }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
