import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const MAX_NAME_LENGTH = 15
const MIN_SESSION_MS = 1000
const MAX_SESSION_MS = 30 * 60 * 1000
const MAX_SCORE = 10000
const MAX_ACCURACY = 100
const MAX_BODY_BYTES = 1024
const DEFAULT_ALLOWED_ORIGIN_PATTERNS = [
  /^https?:\/\/localhost(?::\d+)?$/i,
  /^https?:\/\/127\.0\.0\.1(?::\d+)?$/i,
  /^https:\/\/[a-z0-9-]+\.github\.io$/i,
]

const baseCorsHeaders = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message)
  }
}

function getRequestOrigin(req: Request) {
  const origin = req.headers.get("origin")
  if (origin) return origin

  const referer = req.headers.get("referer")
  if (!referer) return null

  try {
    return new URL(referer).origin
  } catch {
    return null
  }
}

function getConfiguredAllowedOrigins() {
  return (Deno.env.get("ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
}

function isOriginAllowed(origin: string | null) {
  if (!origin) return false

  const configuredOrigins = getConfiguredAllowedOrigins()
  if (configuredOrigins.length > 0) {
    return configuredOrigins.includes(origin)
  }

  return DEFAULT_ALLOWED_ORIGIN_PATTERNS.some((pattern) => pattern.test(origin))
}

function buildCorsHeaders(origin: string | null) {
  return {
    ...baseCorsHeaders,
    "Access-Control-Allow-Origin": isOriginAllowed(origin) ? origin ?? "null" : "null",
  }
}

function parseJsonRequestBody(bodyText: string) {
  let payload: unknown

  try {
    payload = JSON.parse(bodyText)
  } catch {
    throw new Error("Invalid JSON body")
  }

  assert(payload !== null && typeof payload === "object" && !Array.isArray(payload), "Invalid request payload")
  return payload as Record<string, unknown>
}

function sanitizePlayerName(playerName: unknown) {
  assert(typeof playerName === "string", "Invalid name")

  const normalized = playerName.trim()
  assert(normalized.length > 0 && normalized.length <= MAX_NAME_LENGTH, "Invalid name")
  assert(/^[A-Za-z0-9 _.-]+$/.test(normalized), "Invalid name")

  return normalized
}

function parseFiniteNumber(value: unknown, label: string) {
  assert(typeof value === "number" && Number.isFinite(value), `Invalid ${label}`)
  return value
}

function formatElapsedTime(sessionDurationMs: number) {
  const minutes = Math.floor(sessionDurationMs / 60000)
  const seconds = Math.floor((sessionDurationMs % 60000) / 1000)
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
}

serve(async (req) => {
  const origin = getRequestOrigin(req)
  const corsHeaders = buildCorsHeaders(origin)

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    assert(req.method === "POST", "Method not allowed")
    assert(isOriginAllowed(origin), "Origin not allowed")

    const contentType = req.headers.get("content-type") ?? ""
    assert(contentType.toLowerCase().includes("application/json"), "Content-Type must be application/json")

    const contentLengthHeader = req.headers.get("content-length")
    const contentLength = contentLengthHeader ? Number(contentLengthHeader) : 0
    assert(!Number.isFinite(contentLength) || contentLength <= MAX_BODY_BYTES, "Payload too large")

    const rawBody = await req.text()
    assert(rawBody.length > 0 && rawBody.length <= MAX_BODY_BYTES, "Payload too large")

    const payload = parseJsonRequestBody(rawBody)
    const playerName = sanitizePlayerName(payload.player_name)
    const score = parseFiniteNumber(payload.score, "score")
    const accuracy = parseFiniteNumber(payload.accuracy, "accuracy")
    const sessionDurationMs = parseFiniteNumber(payload.session_duration_ms, "session duration")
    const timeElapsed = payload.time_elapsed

    assert(Number.isInteger(score) && score >= 1 && score <= MAX_SCORE, "Invalid score")
    assert(accuracy >= 0 && accuracy <= MAX_ACCURACY, "Invalid accuracy")
    assert(Number.isInteger(sessionDurationMs), "Invalid session duration")
    assert(sessionDurationMs >= MIN_SESSION_MS && sessionDurationMs <= MAX_SESSION_MS, "Invalid session duration")
    assert(typeof timeElapsed === "string" && /^\d{2}:\d{2}$/.test(timeElapsed), "Invalid time elapsed")

    const durationSec = sessionDurationMs / 1000
    const hitsPerSecond = score / durationSec
    if (hitsPerSecond > 15 && score > 20) {
      throw new Error("Anomalous performance detected (Too fast)")
    }

    if (accuracy === 100 && score > 60) {
      throw new Error("Anomalous accuracy detected")
    }

    const msPerHit = sessionDurationMs / score
    if (score > 10 && msPerHit < 80) {
      throw new Error("Inconsistent timing detected")
    }

    const expectedTimeElapsed = formatElapsedTime(sessionDurationMs)
    if (timeElapsed !== expectedTimeElapsed) {
      throw new Error("Inconsistent timing data detected")
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    )

    const { data, error } = await supabaseClient
      .from("leaderboard")
      .insert([
        {
          player_name: playerName,
          score,
          accuracy,
          time_elapsed: expectedTimeElapsed,
        }
      ])
      .select()

    if (error) throw error

    return new Response(JSON.stringify({ success: true, data }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error"

    return new Response(JSON.stringify({ error: message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    })
  }
})
