import { NextResponse } from "next/server";
import { openai } from "@ai-sdk/openai";
import { generateObject } from "ai";
import { z } from "zod";

export const runtime = "nodejs";

const IntentSchema = z.object({
  intent: z.enum(["QUERY_TUITION", "UNPAID_TUITION", "PAY_TUITION", "UNKNOWN"]),
  studentNo: z.string().nullable(),
  term: z.string().nullable(), // e.g. "2024-FALL"
  amount: z.number().nullable(),
});

export async function POST(req) {
  try {
    const { message } = await req.json();

    // Required env vars
    const gateway = process.env.GATEWAY_BASE_URL;
    if (!gateway) throw new Error("GATEWAY_BASE_URL is not defined");

    // 1) AI extracts intent + parameters
    const parsed = await parseIntentWithAI(message);

    // 2) Execute intent by calling backend
    if (parsed.intent === "QUERY_TUITION") {
      if (!parsed.studentNo) {
        return NextResponse.json({
          reply:
            "I couldn't find the student number. Example: 'Show tuition details for student 1001'.",
        });
      }

      const r = await fetch(
        `${gateway}/api/v1/tuition/${encodeURIComponent(parsed.studentNo)}`
      );
      const text = await r.text();

      if (!r.ok) {
        return NextResponse.json({
          reply: `Query tuition failed (${r.status}): ${text}`,
        });
      }

      const data = safeJson(text);
      return NextResponse.json({ reply: formatQueryTuition(data) });
    }

    if (parsed.intent === "PAY_TUITION") {
      if (!parsed.studentNo || !parsed.term || parsed.amount == null) {
        return NextResponse.json({
          reply:
            "To pay tuition, I need: studentNo + term + amount. Example: 'Pay 500 for 2024-FALL for student 1001'.",
        });
      }

      const r = await fetch(`${gateway}/api/v1/tuition/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentNo: parsed.studentNo,
          term: parsed.term,
          amount: parsed.amount,
        }),
      });

      const text = await r.text();

      if (!r.ok) {
        return NextResponse.json({
          reply: `Pay tuition failed (${r.status}): ${text}`,
        });
      }

      const data = safeJson(text);
      return NextResponse.json({ reply: formatPayTuition(data, parsed) });
    }

    if (parsed.intent === "UNPAID_TUITION") {
      if (!parsed.term) {
        return NextResponse.json({
          reply:
            "For unpaid tuition list, I need the term. Example: 'Show unpaid tuition list for 2024-FALL (admin)'.",
        });
      }

      const token = await getAdminToken(gateway);

      const r = await fetch(
        `${gateway}/api/v1/tuition/unpaid?term=${encodeURIComponent(
          parsed.term
        )}&page=1&limit=10`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const text = await r.text();

      if (!r.ok) {
        return NextResponse.json({
          reply: `Unpaid list failed (${r.status}): ${text}`,
        });
      }

      const data = safeJson(text);
      return NextResponse.json({ reply: formatUnpaid(data, parsed.term) });
    }

    return NextResponse.json({
      reply:
        "I can help with:\n• Tuition query: 'Show tuition details for student 1001'\n• Pay tuition: 'Pay 500 for 2024-FALL for student 1001'\n• Unpaid list (admin): 'Show unpaid tuition list for 2024-FALL (admin)'",
    });
  } catch (e) {
    return NextResponse.json(
      { reply: `Server error: ${e?.message || e}` },
      { status: 500 }
    );
  }
}

/** ---------------- AI INTENT PARSING ---------------- */
async function parseIntentWithAI(text) {
  const result = await generateObject({
    model: openai("gpt-4o-mini"),
    schema: IntentSchema,
    prompt: `
You are an AI assistant for a university tuition payment system.

Extract the user's intent and parameters.

Intents:
- QUERY_TUITION: user wants tuition/balance for a student
- PAY_TUITION: user wants to pay tuition
- UNPAID_TUITION: user wants the admin unpaid list for a term
- UNKNOWN: unrelated

Rules:
- studentNo: numeric string like "1001" (null if missing)
- term: "YYYY-FALL|SPRING|SUMMER|WINTER" (null if missing)
- amount: number (null if missing)
Return ONLY JSON that matches the schema.

User message: ${JSON.stringify(text)}
`,
  });

  return result.object;
}

/** ---------------- ADMIN AUTH ---------------- */
async function getAdminToken(gateway) {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !password) {
    throw new Error("ADMIN_USERNAME or ADMIN_PASSWORD is missing");
  }

  const r = await fetch(`${gateway}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  const text = await r.text();
  const j = safeJson(text);

  if (!r.ok) throw new Error(j?.message || `Admin login failed: ${text}`);
  if (!j?.token) throw new Error("Admin login succeeded but token missing.");
  return j.token;
}

/** ---------------- FORMATTERS ---------------- */
function formatQueryTuition(t) {
  return [
    "Tuition details:",
    `- Student No: ${t?.studentNo ?? "-"}`,
    `- Term: ${t?.term ?? "-"}`,
    `- Total Tuition: ${t?.tuitionTotal ?? "-"}`,
    `- Remaining Balance: ${t?.balance ?? "-"}`,
  ].join("\n");
}

function formatPayTuition(resp, req) {
  const status = resp?.paymentStatus || resp?.status || "Payment processed";
  const remaining = resp?.remainingBalance ?? resp?.balance ?? "(not provided)";

  return [
    `${status}`,
    `- Student No: ${resp?.studentNo ?? req.studentNo}`,
    `- Term: ${resp?.term ?? req.term}`,
    `- Paid Amount: ${req.amount}`,
    `- Remaining Balance: ${remaining}`,
  ].join("\n");
}

function formatUnpaid(resp, term) {
  const totalUnpaid = resp?.totalUnpaid ?? resp?.total ?? resp?.count ?? "-";
  const records = resp?.records || resp?.items || resp?.data || [];
  const sample = Array.isArray(records) ? records.slice(0, 8) : [];

  const list =
    sample.length > 0
      ? sample
          .map((x) => {
            const s = x.student_no ?? x.studentNo ?? "-";
            const total = x.tuition_total ?? x.tuitionTotal ?? "-";
            const paid = x.amount_paid ?? x.amountPaid ?? "-";
            const bal = x.balance ?? x.remaining ?? "-";
            return `- ${s} | total: ${total} | paid: ${paid} | balance: ${bal}`;
          })
          .join("\n")
      : "- (no records returned)";

  return [
    "Unpaid Tuition List (Admin)",
    `- Term: ${term}`,
    `- Total Unpaid: ${totalUnpaid}`,
    "",
    "First records:",
    list,
  ].join("\n");
}

/** ---------------- UTILS ---------------- */
function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}
